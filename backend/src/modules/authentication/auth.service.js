import { AppError, conflict, tooManyRequests } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import { hashPassword } from '../../utils/password.js'
import { generateCode, codeVerifier, verifierMatches, generateOpaqueToken, hashToken } from '../../utils/tokens.js'
import * as repository from './auth.repository.js'
import { deliverCode } from './code-delivery.js'

const CHALLENGE_TTL_MS = 10 * 60 * 1000
const RESEND_COOLDOWN_SECONDS = 60

export async function signup(input) {
  const existing = await repository.findAccountByEmail(input.email)

  if (existing) {
    // Deliberately does not reveal whether the account is verified; the client
    // only needs to know this email is already in use.
    throw conflict('EMAIL_ALREADY_REGISTERED', 'This email is already registered. Sign in to continue.')
  }

  const passwordHash = await hashPassword(input.password)
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS)
  const code = generateCode()

  const { account, challenge } = await repository.createAccountWithChallenge(
    { ...input, passwordHash },
    { verifier: '', expiresAt, code },
  )

  await repository.setChallengeVerifier(challenge.id, codeVerifier(code, challenge.id))

  try {
    await deliverCode(account.email, code, challenge.id)
  } catch (error) {
    // The account and challenge exist but no code reached the user, so the
    // registration is unusable. Roll it back so a retry starts clean and the
    // email address is not left occupied by a half-finished signup.
    await repository.discardRegistration(challenge.id, account.id).catch(() => {})
    throw new AppError(
      'EMAIL_DELIVERY_FAILED',
      'We could not send your verification email. Try again in a moment.',
      503,
      { details: { reason: error.code ?? 'EMAIL_DELIVERY_FAILED' } },
    )
  }

  return {
    challengeId: challenge.id,
    expiresAt: challenge.expiresAt.toISOString(),
    expiresInSeconds: Math.round((challenge.expiresAt.getTime() - Date.now()) / 1000),
    nextStep: 'VERIFY_EMAIL',
  }
}

export async function resend(challengeId) {
  const challenge = await repository.findChallenge(challengeId)

  if (!challenge || challenge.consumedAt || challenge.invalidatedAt) {
    throw new AppError('CHALLENGE_NOT_FOUND', 'Start registration again to get a new code.', 400)
  }

  // Cooldown is measured from the moment the challenge row was created, which
  // is the only durable record of when the code was issued.
  const secondsSinceIssue = Math.max(0, Math.floor((Date.now() - challenge.createdAt.getTime()) / 1000))

  if (secondsSinceIssue < RESEND_COOLDOWN_SECONDS) {
    throw tooManyRequests(
      'RESEND_TOO_SOON',
      'Wait a moment before requesting another code.',
      RESEND_COOLDOWN_SECONDS - secondsSinceIssue,
    )
  }

  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS)
  const code = generateCode()
  const replacement = await repository.replaceChallenge(challengeId, challenge.accountId, '', expiresAt)

  if (!replacement) {
    throw new AppError('CHALLENGE_NOT_FOUND', 'Start registration again to get a new code.', 400)
  }

  await repository.setChallengeVerifier(replacement.id, codeVerifier(code, replacement.id))

  const account = await repository.findAccountEmailById(challenge.accountId)
  if (account) {
    try {
      await deliverCode(account.email, code, replacement.id)
    } catch (error) {
      // The new challenge replaced the old one, so the user now has no usable
      // code. Invalidate it (and the account it belongs to keeps its old,
      // already-invalidated challenge) and ask them to start again.
      await repository.invalidateChallenge(replacement.id).catch(() => {})
      throw new AppError(
        'EMAIL_DELIVERY_FAILED',
        'We could not send a new code. Try again in a moment.',
        503,
        { details: { reason: error.code ?? 'EMAIL_DELIVERY_FAILED' } },
      )
    }
  }

  return {
    challengeId: replacement.id,
    expiresAt: replacement.expiresAt.toISOString(),
    expiresInSeconds: Math.round((replacement.expiresAt.getTime() - Date.now()) / 1000),
    nextStep: 'VERIFY_EMAIL',
  }
}

export async function verifyEmail(challengeId, code) {
  const challenge = await repository.findChallenge(challengeId)

  if (!challenge || challenge.portal !== 'ORGANISATION' || challenge.purpose !== 'EMAIL_VERIFICATION') {
    throw new AppError('CHALLENGE_NOT_FOUND', 'This code is no longer valid. Request a new one.', 400)
  }

  if (challenge.consumedAt) {
    throw new AppError('CHALLENGE_ALREADY_USED', 'This code has already been used. Request a new one.', 400)
  }

  if (challenge.attempts >= env.verificationMaxAttempts) {
    await repository.invalidateChallenge(challengeId)
    throw tooManyRequests(
      'CHALLENGE_ATTEMPTS_EXCEEDED',
      'Too many attempts. Request a new code.',
      RESEND_COOLDOWN_SECONDS,
    )
  }

  if (challenge.invalidatedAt || challenge.expiresAt.getTime() <= Date.now()) {
    throw new AppError('CHALLENGE_EXPIRED', 'This code has expired. Request a new one.', 400)
  }

  if (!verifierMatches(code, challengeId, await repository.getChallengeVerifier(challengeId))) {
    const updated = await repository.recordFailedAttempt(challengeId)
    const attempts = updated?.attempts ?? challenge.attempts + 1
    const remaining = Math.max(0, env.verificationMaxAttempts - attempts)

    if (remaining === 0) {
      await repository.invalidateChallenge(challengeId)
      throw tooManyRequests(
        'CHALLENGE_ATTEMPTS_EXCEEDED',
        'Too many attempts. Request a new code.',
        RESEND_COOLDOWN_SECONDS,
      )
    }

    throw new AppError('INVALID_CODE', 'That code does not match. Try again.', 400, {
      details: { attemptsRemaining: remaining },
    })
  }

  // Consume first. Exactly one concurrent request can match this update, so a
  // code can never be redeemed twice even under a race.
  const consumed = await repository.consumeChallenge(challengeId, new Date())
  if (!consumed) {
    throw new AppError('CHALLENGE_ALREADY_USED', 'This code has already been used. Request a new one.', 400)
  }

  await repository.markEmailVerified(challenge.accountId)

  const sessionToken = generateOpaqueToken()
  const sessionExpiresAt = new Date(Date.now() + env.sessionTtlMinutes * 60 * 1000)
  await repository.createSetupSession(challenge.accountId, hashToken(sessionToken), sessionExpiresAt)

  return {
    sessionToken,
    sessionExpiresAt,
    body: {
      accountStatus: 'ACTIVE',
      emailVerified: true,
      nextStep: 'REGISTER_ORGANISATION',
    },
  }
}
