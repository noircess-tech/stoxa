import { AppError, tooManyRequests } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import { hashPassword } from '../../utils/password.js'
import { generateCode, codeVerifier, verifierMatches, generateOpaqueToken, hashToken } from '../../utils/tokens.js'
import { sendPasswordResetCode } from '../../integrations/email/resend.client.js'
import * as repository from './recovery.repository.js'

const CHALLENGE_TTL_MS = 10 * 60 * 1000
const RESET_TOKEN_TTL_MS = 10 * 60 * 1000
const RESEND_COOLDOWN_SECONDS = 60

/**
 * The reply for a request, whether or not the address exists.
 *
 * Returning "no account with that email" turns this endpoint into a way to test
 * whether someone has a STOXA account. The response is therefore identical in
 * both cases, including the shape of the challenge id.
 */
function challengeEnvelope(challengeId, expiresAt) {
  return {
    challengeId,
    expiresAt: expiresAt.toISOString(),
    expiresInSeconds: Math.round((expiresAt.getTime() - Date.now()) / 1000),
    nextStep: 'VERIFY_RESET_CODE',
  }
}

export async function request(email) {
  const account = await repository.findAccountIdByEmail(email)

  if (!account) {
    // Same 202 and the same field names as a real request. The id is random so
    // it cannot be told apart from a genuine one; a challenge is never stored.
    return challengeEnvelope(generateOpaqueToken().slice(0, 24), new Date(Date.now() + CHALLENGE_TTL_MS))
  }

  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS)
  const code = generateCode()

  const challenge = await repository.createRecoveryChallenge(account.id, '', expiresAt)
  // The verifier is bound to the challenge id, which only exists after insert.
  await repository.setChallengeVerifier(challenge.id, codeVerifier(code, challenge.id))

  try {
    await sendPasswordResetCode({
      to: email,
      code,
      expiresInMinutes: env.verificationCodeTtlMinutes,
    })
  } catch (error) {
    // A reset whose code never arrived is useless, so the challenge is burned
    // rather than left live. The caller still gets the generic reply: saying
    // "we could not email you" would confirm the address exists.
    await repository.invalidateChallenge(challenge.id).catch(() => {})
    if (env.isProduction) {
      return challengeEnvelope(generateOpaqueToken().slice(0, 24), expiresAt)
    }
    throw new AppError(
      'EMAIL_DELIVERY_FAILED',
      'We could not send the reset email. Try again in a moment.',
      503,
      { details: { reason: error.code ?? 'EMAIL_DELIVERY_FAILED' } },
    )
  }

  return challengeEnvelope(challenge.id, challenge.expiresAt)
}

export async function resend(challengeId) {
  const challenge = await repository.findRecoveryChallenge(challengeId)

  if (!challenge || challenge.purpose !== 'RECOVERY' || challenge.consumedAt || challenge.invalidatedAt) {
    throw new AppError('CHALLENGE_NOT_FOUND', 'Start the reset again to get a new code.', 400)
  }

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
  const replacement = await repository.replaceRecoveryChallenge(challengeId, challenge.accountId, '', expiresAt)

  if (!replacement) {
    throw new AppError('CHALLENGE_NOT_FOUND', 'Start the reset again to get a new code.', 400)
  }

  await repository.setChallengeVerifier(replacement.id, codeVerifier(code, replacement.id))

  // The address comes from the challenge's own account, never from the request,
  // so a challenge id cannot be used to mail an arbitrary address.
  const email = await repository.findAccountEmailById(challenge.accountId)
  if (!email) {
    await repository.invalidateChallenge(replacement.id).catch(() => {})
    throw new AppError('CHALLENGE_NOT_FOUND', 'Start the reset again to get a new code.', 400)
  }

  try {
    await sendPasswordResetCode({ to: email, code, expiresInMinutes: env.verificationCodeTtlMinutes })
  } catch {
    await repository.invalidateChallenge(replacement.id).catch(() => {})
    throw new AppError('EMAIL_DELIVERY_FAILED', 'We could not send a new code. Try again in a moment.', 503)
  }

  return challengeEnvelope(replacement.id, replacement.expiresAt)
}

/**
 * Checks a reset code and issues a short-lived reset token.
 *
 * The code and the token are separate steps so the password itself is not sent
 * alongside the code. A six-digit code is guessable in principle; a token
 * returned only after a correct code is not.
 */
export async function verify(challengeId, code) {
  const challenge = await repository.findRecoveryChallenge(challengeId)

  if (!challenge || challenge.purpose !== 'RECOVERY') {
    throw new AppError('CHALLENGE_NOT_FOUND', 'This code is no longer valid. Request a new one.', 400)
  }

  if (challenge.consumedAt) {
    throw new AppError('CHALLENGE_ALREADY_USED', 'This code has already been used. Request a new one.', 400)
  }

  if (challenge.invalidatedAt || challenge.expiresAt.getTime() <= Date.now()) {
    // 410 so the client can offer "request a new code" rather than a generic
    // failure. It reads RESET_CODE_EXPIRED and shows the expired state.
    throw new AppError('RESET_CODE_EXPIRED', 'This reset code has expired. Request a new code.', 410)
  }

  if (challenge.attempts >= env.verificationMaxAttempts) {
    await repository.invalidateChallenge(challengeId)
    throw tooManyRequests('CHALLENGE_ATTEMPTS_EXCEEDED', 'Too many attempts. Request a new code.', RESEND_COOLDOWN_SECONDS)
  }

  if (!verifierMatches(code, challengeId, challenge.verifier)) {
    const updated = await repository.recordFailedAttempt(challengeId)
    const attempts = updated?.attempts ?? challenge.attempts + 1
    const remaining = Math.max(0, env.verificationMaxAttempts - attempts)

    if (remaining === 0) {
      await repository.invalidateChallenge(challengeId)
      throw tooManyRequests('CHALLENGE_ATTEMPTS_EXCEEDED', 'Too many attempts. Request a new code.', RESEND_COOLDOWN_SECONDS)
    }

    throw new AppError('INVALID_CODE', 'We couldn’t verify that code. Check it and try again.', 400, {
      details: { attemptsRemaining: remaining },
    })
  }

  // Consume first: exactly one concurrent request can flip the row, so a code
  // can never be redeemed twice even under a race.
  const consumed = await repository.consumeChallenge(challengeId, new Date())
  if (!consumed) {
    throw new AppError('CHALLENGE_ALREADY_USED', 'This code has already been used. Request a new one.', 400)
  }

  /**
   * The reset token is a fresh opaque value, hashed and stored as a recovery
   * challenge of its own. Reusing the six-digit code as the authorisation to set
   * a password would mean the password could be changed with only the code, and
   * the code is the weaker secret.
   */
  const resetToken = generateOpaqueToken()
  const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS)

  const tokenChallenge = await repository.createRecoveryChallenge(
    challenge.accountId,
    hashToken(resetToken),
    expiresAt,
  )

  return {
    resetToken,
    expiresAt,
    challengeId: tokenChallenge.id,
  }
}

/**
 * Sets the new password.
 *
 * The reset token is matched by its hash against a live challenge, so a token
 * that was never issued — or one already used — matches nothing.
 */
export async function complete(resetToken, password) {
  const tokenHash = hashToken(resetToken)
  const challenge = await repository.findRecoveryChallengeByVerifier(tokenHash)

  if (!challenge || challenge.purpose !== 'RECOVERY' || challenge.consumedAt ||
      challenge.invalidatedAt || challenge.expiresAt.getTime() <= Date.now()) {
    throw new AppError('RESET_TOKEN_EXPIRED', 'Your password reset has expired. Request a new code.', 410)
  }

  const consumed = await repository.consumeChallenge(challenge.id, new Date())
  if (!consumed) {
    throw new AppError('RESET_TOKEN_EXPIRED', 'Your password reset has expired. Request a new code.', 410)
  }

  const passwordHash = await hashPassword(password)
  const result = await repository.completeReset(challenge.accountId, passwordHash)

  return result
}
