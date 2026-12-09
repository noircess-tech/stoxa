import { AppError, conflict, tooManyRequests } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import { hashPassword, verifyPassword } from '../../utils/password.js'
import { generateCode, codeVerifier, verifierMatches, generateOpaqueToken, hashToken } from '../../utils/tokens.js'
import { recordAuditEvent } from '../../services/auditService.js'
import { activeAssignment, hasWorkspaceBypassPermission, platformPassword, workspacePermissionsFor } from '../platform/platform-access.js'
import { ensureSandboxOrganisation, isInternalSandbox, presentSandboxOrganisation, sandboxEntitlementsFor } from '../organisations/sandbox.service.js'
import * as repository from './auth.repository.js'
import { sessionKindFor } from './session.kind.js'
import { presentAccount, presentAdminPreviewSession, presentMembership } from './session.view.js'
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

  if (await repository.findAccountByUsername(input.username)) {
    throw conflict('USERNAME_ALREADY_REGISTERED', 'This username is already registered. Choose another.')
  }

  const passwordHash = await hashPassword(input.password)
  const expiresAt = new Date(Date.now() + CHALLENGE_TTL_MS)
  const code = generateCode()

  let account, challenge
  try {
    ;({ account, challenge } = await repository.createAccountWithChallenge(
      { ...input, passwordHash }, { verifier: '', expiresAt, code },
    ))
  } catch (error) {
    if (error.code === 'P2002') {
      const usernameTaken = await repository.findAccountByUsername(input.username)
      throw conflict(usernameTaken ? 'USERNAME_ALREADY_REGISTERED' : 'EMAIL_ALREADY_REGISTERED',
        usernameTaken ? 'This username is already registered. Choose another.' : 'This email is already registered. Sign in to continue.')
    }
    throw error
  }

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
      account: presentAccount(await repository.findAccountProfile(challenge.accountId)),
      accountStatus: 'ACTIVE',
      emailVerified: true,
      nextStep: 'REGISTER_ORGANISATION',
    },
  }
}

/**
 * A real, pre-computed hash used to burn the same work when the email is wrong.
 *
 * Without this, an unknown email returns before scrypt runs (~100ms) while a
 * known email with a bad password pays for it. The difference is measurable from
 * outside, which turns the login endpoint into an account-existence oracle for
 * anyone willing to time it. Comparing against this constant costs the same as a
 * real check and always fails.
 *
 * Written out rather than hashed at boot: hashing on startup would add a delay
 * to the first request for no benefit.
 */
const DUMMY_PASSWORD_HASH =
  'scrypt$131072$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='

async function establishAdminPreviewSession(account) {
  const sandbox = await ensureSandboxOrganisation()
  const sessionToken = generateOpaqueToken()
  const sessionExpiresAt = new Date(Date.now() + env.sessionTtlMinutes * 60 * 1000)
  const tokenHash = hashToken(sessionToken)

  const session = await repository.createAdminPreviewSession(account.id, sandbox.id, tokenHash, sessionExpiresAt)
  await repository.revokeOtherSessions(account.id, session.id).catch(() => {})
  await repository.recordSignIn(account.id)

  const assignment = account.platformRole
  const permissions = workspacePermissionsFor(assignment)
  const entitlements = sandboxEntitlementsFor(assignment)
  const organisation = presentSandboxOrganisation(sandbox)

  await recordAuditEvent({
    portal: 'ORGANISATION',
    action: 'ADMIN_ORGANISATION_SIGN_IN',
    actorAccountId: account.id,
    actorAdminId: assignment.adminId,
    organisationId: sandbox.id,
    details: { role: assignment.role, accessMode: 'ADMIN_PREVIEW' },
  })
  await recordAuditEvent({
    portal: 'ORGANISATION',
    action: 'ADMIN_ONBOARDING_BYPASSED',
    actorAccountId: account.id,
    actorAdminId: assignment.adminId,
    organisationId: sandbox.id,
    details: { role: assignment.role, permission: 'ORGANISATION_WORKSPACE_BYPASS' },
  })

  return {
    sessionToken,
    sessionExpiresAt,
    body: presentAdminPreviewSession({ account, assignment, permissions, organisation, entitlements }),
  }
}

/**
 * Turns an account into the session the client is handed.
 *
 * Separated from the credential check so the "may this account sign in at all"
 * rules sit in one place: a suspended or unverified account is refused before
 * any session is created, not after.
 */
export async function signIn(input, account) {
  const dedicatedPlatformAdmin = Boolean(account?.platformRole && !account.platformRole.customerAccessPreserved)
  const expectedHash = dedicatedPlatformAdmin
    ? (platformPassword(account) ?? DUMMY_PASSWORD_HASH)
    : (account?.passwordHash ?? DUMMY_PASSWORD_HASH)

  // Always perform a verification, even when no account matched, so the
  // response time does not depend on whether the identifier exists.
  const passwordMatches = await verifyPassword(input.password, expectedHash)

  if (!account || !passwordMatches) {
    if (dedicatedPlatformAdmin) {
      await recordAuditEvent({
        portal: 'ORGANISATION',
        action: 'ADMIN_ORGANISATION_SIGN_IN_FAILED',
        actorAccountId: account.id,
        actorAdminId: account.platformRole.adminId,
        details: { reason: 'INVALID_CREDENTIALS' },
      }).catch(() => {})
    }
    // One message for both cases. Saying "no such account" would hand an
    // attacker a list of valid emails, which is the input to credential
    // stuffing.
    throw new AppError('INVALID_CREDENTIALS', 'Check your username and password, then try again.', 401)
  }

  if (dedicatedPlatformAdmin) {
    if (!hasWorkspaceBypassPermission(account.platformRole)) {
      await recordAuditEvent({
        portal: 'ORGANISATION',
        action: 'ADMIN_WORKSPACE_BYPASS_DENIED',
        actorAccountId: account.id,
        actorAdminId: account.platformRole.adminId,
        details: { role: account.platformRole.role, reason: 'PERMISSION_MISSING' },
      }).catch(() => {})
      throw new AppError('INVALID_CREDENTIALS', 'Check your username and password, then try again.', 401)
    }

    if (account.emailVerifiedAt === null) {
      throw new AppError('EMAIL_NOT_VERIFIED', 'Verify your email address before signing in.', 403)
    }

    if (account.status !== 'ACTIVE') {
      await recordAuditEvent({
        portal: 'ORGANISATION',
        action: 'ADMIN_WORKSPACE_ACCESS_DENIED',
        actorAccountId: account.id,
        actorAdminId: account.platformRole.adminId,
        details: { reason: 'ACCOUNT_NOT_ACTIVE', status: account.status },
      }).catch(() => {})
      throw new AppError('ACCOUNT_NOT_ACTIVE', 'This account is not active. Contact support.', 403)
    }

    if (!activeAssignment(account.platformRole)) {
      await recordAuditEvent({
        portal: 'ORGANISATION',
        action: 'ADMIN_WORKSPACE_ACCESS_DENIED',
        actorAccountId: account.id,
        actorAdminId: account.platformRole.adminId,
        details: { reason: 'ADMIN_NOT_ACTIVE' },
      }).catch(() => {})
      throw new AppError('ADMIN_NOT_ACTIVE', 'This administrator account is not active.', 403)
    }

    return establishAdminPreviewSession(account)
  }

  // An account whose email was never verified has no usable password flow yet.
  // The client switches on this code to offer a resend.
  if (account.emailVerifiedAt === null) {
    throw new AppError('EMAIL_NOT_VERIFIED', 'Verify your email address before signing in.', 403)
  }

  if (account.status !== 'ACTIVE') {
    throw new AppError('ACCOUNT_NOT_ACTIVE', 'This account is not active. Contact support.', 403)
  }

  if (!account.passwordHash) {
    // No password on file: an invited account that never completed setup.
    // Refuse rather than fall through, because verifyPassword('') on an absent
    // hash would fail anyway and this states the reason.
    throw new AppError('INVALID_CREDENTIALS', 'Check your username and password, then try again.', 401)
  }

  const membership = await repository.findPrimaryMembership(account.id)

  if (!membership && account.platformRole?.customerAccessPreserved &&
      activeAssignment(account.platformRole) && hasWorkspaceBypassPermission(account.platformRole)) {
    return establishAdminPreviewSession(account)
  }

  /**
   * The session kind follows what the user still has to do, because the rest of
   * the API already keys authorisation off it.
   *
   * Organisation registration refuses anything that is not a SETUP session
   * (see organisation.service.js -> assertCanRegister). So a verified user with
   * no organisation must be issued SETUP here, otherwise the "Register your
   * organisation" button the sign-in page shows them leads straight to a 403
   * and they cannot progress.
   *
   * Once they belong to an organisation, the stronger AUTHENTICATED kind is the
   * correct one — and it is also what stops a normal login being used to create
   * additional tenants.
   */
  const kind = sessionKindFor(membership)

  const sessionToken = generateOpaqueToken()
  const sessionExpiresAt = new Date(Date.now() + env.sessionTtlMinutes * 60 * 1000)
  const tokenHash = hashToken(sessionToken)

  const session = kind === 'AUTHENTICATED'
    ? await repository.createAuthenticatedSession(account.id, tokenHash, sessionExpiresAt)
    : await repository.createSetupSession(account.id, tokenHash, sessionExpiresAt)

  // A successful password check is the one moment it is worth evicting sessions
  // the user may not remember creating.
  await repository.revokeOtherSessions(account.id, session.id).catch(() => {})
  await repository.recordSignIn(account.id)

  const onboardingComplete = membership?.organisation?.onboarding?.nextStep === 'COMPLETE'

  return {
    sessionToken,
    sessionExpiresAt,
    body: {
      authenticated: true,
      accessMode: 'STANDARD',
      onboardingRequired: !membership || !onboardingComplete,
      organisationRequired: !membership,
      subscriptionRequired: Boolean(membership && !onboardingComplete),
      account: presentAccount(account),
      // Read by the client to decide between the dashboard and registration.
      ...presentMembership(membership),
      accountStatus: account.status,
      emailVerified: true,
      sessionKind: kind,
    },
  }
}

/**
 * Rehydrates a client's auth state from its session.
 *
 * Called on a page refresh. Without it every reload loses the account and the
 * user is bounced back to the sign-in form while still holding a valid cookie.
 *
 * The token is not reissued: the caller already has it, and rotating it on a
 * read would break other tabs holding the same token. The CSRF value is
 * recomputed because it is derived from the session and kept only in memory
 * client-side, so it is gone after a refresh.
 */
export async function currentSession(session) {
  const account = await repository.findAccountProfile(session.account.id)

  if (!account) {
    // The session outlived its account. Treat as signed out rather than 500.
    throw new AppError('UNAUTHENTICATED', 'Sign in to continue.', 401)
  }

  if (session.accessMode === 'ADMIN_PREVIEW') {
    const assignment = account.platformRole
    if (
      account.status !== 'ACTIVE' ||
      account.emailVerifiedAt === null ||
      !activeAssignment(assignment) ||
      !hasWorkspaceBypassPermission(assignment) ||
      !isInternalSandbox(session.organisation)
    ) {
      throw new AppError('UNAUTHENTICATED', 'Sign in to continue.', 401)
    }
    return {
      ...presentAdminPreviewSession({
        account,
        assignment,
        permissions: workspacePermissionsFor(assignment),
        organisation: presentSandboxOrganisation(session.organisation),
        entitlements: sandboxEntitlementsFor(assignment),
      }),
      sessionExpiresAt: session.expiresAt.toISOString(),
    }
  }

  const membership = await repository.findPrimaryMembership(account.id)
  const onboardingComplete = membership?.organisation?.onboarding?.nextStep === 'COMPLETE'

  return {
    authenticated: true,
    accessMode: 'STANDARD',
    onboardingRequired: !membership || !onboardingComplete,
    organisationRequired: !membership,
    subscriptionRequired: Boolean(membership && !onboardingComplete),
    account: presentAccount(account),
    ...presentMembership(membership),
    accountStatus: account.status,
    emailVerified: account.emailVerifiedAt !== null,
    sessionKind: session.kind,
    sessionExpiresAt: session.expiresAt.toISOString(),
  }
}

export async function listMemberships(accountId) {
  const memberships = await repository.findAccountMemberships(accountId)
  return memberships.map(({ publicId, role, status, organisation }) => ({
    publicId, role, status,
    organisation: { id: organisation.id, publicId: organisation.publicId, name: organisation.name },
    workspaceAvailable: status === 'ACTIVE' && organisation.onboarding?.nextStep === 'COMPLETE',
  }))
}

export async function updateProfile(session, input) {
  if (!session.account.emailVerifiedAt || session.portal !== 'ORGANISATION') {
    throw new AppError('EMAIL_NOT_VERIFIED', 'Verify your email before updating your profile.', 403)
  }
  try {
    return { account: presentAccount(await repository.updateAccountProfile(session.account.id, input)) }
  } catch (error) {
    if (input.username && error?.code === 'P2002') {
      throw conflict('USERNAME_ALREADY_REGISTERED', 'This username is already registered. Choose another.')
    }
    throw error
  }
}
