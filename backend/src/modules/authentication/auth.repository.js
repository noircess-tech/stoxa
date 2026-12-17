import { prisma } from '../../config/database.js'

export function findAccountByEmail(email) {
  return prisma.account.findUnique({
    where: { email },
    select: { id: true, email: true, status: true, passwordHash: true, emailVerifiedAt: true },
  })
}

export function findAccountEmailById(id) {
  return prisma.account.findUnique({ where: { id }, select: { email: true } })
}

export function createAccountWithChallenge(account, challenge) {
  return prisma.$transaction(async (tx) => {
    const created = await tx.account.create({
      data: {
        email: account.email,
        username: account.username,
        firstName: account.firstName,
        lastName: account.lastName,
        phoneNumber: account.phoneNumber,
        passwordHash: account.passwordHash,
        termsAcceptedAt: account.termsAcceptedAt,
        status: 'EMAIL_VERIFICATION_PENDING',
      },
      select: { id: true, email: true },
    })

    const createdChallenge = await tx.authChallenge.create({
      data: {
        accountId: created.id,
        portal: 'ORGANISATION',
        purpose: 'EMAIL_VERIFICATION',
        // Placeholder: the verifier is bound to the challenge id, which only
        // exists after this insert. Replaced immediately by the service.
        verifier: challenge.verifier,
        expiresAt: challenge.expiresAt,
      },
      select: { id: true, expiresAt: true },
    })

    return { account: created, challenge: createdChallenge }
  })
}

export function setChallengeVerifier(challengeId, verifier) {
  return prisma.authChallenge.update({ where: { id: challengeId }, data: { verifier } })
}

export function getChallengeVerifier(challengeId) {
  return prisma.authChallenge.findUnique({
    where: { id: challengeId },
    select: { verifier: true },
  }).then((row) => row?.verifier)
}

export function findChallenge(challengeId) {
  return prisma.authChallenge.findUnique({
    where: { id: challengeId },
    select: {
      id: true,
      accountId: true,
      portal: true,
      purpose: true,
      attempts: true,
      createdAt: true,
      expiresAt: true,
      consumedAt: true,
      invalidatedAt: true,
    },
  })
}

/**
 * Burns the previous challenge and issues a new one in one transaction, so a
 * resend can never leave two live codes for the same account.
 */
export function replaceChallenge(challengeId, accountId, verifier, expiresAt) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.authChallenge.updateMany({
      where: { id: challengeId, accountId, consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: new Date() },
    })

    if (updated.count === 0) return null

    return tx.authChallenge.create({
      data: {
        accountId,
        portal: 'ORGANISATION',
        purpose: 'EMAIL_VERIFICATION',
        verifier,
        expiresAt,
      },
      select: { id: true, expiresAt: true },
    })
  })
}

/**
 * Consumes a challenge atomically. The WHERE clause carries the whole guard —
 * not consumed, not invalidated, not expired — so two concurrent requests with
 * the same code cannot both succeed.
 */
export async function consumeChallenge(challengeId, now) {
  const result = await prisma.authChallenge.updateMany({
    where: { id: challengeId, consumedAt: null, invalidatedAt: null, expiresAt: { gt: now } },
    data: { consumedAt: now },
  })
  return result.count === 1
}

export function recordFailedAttempt(challengeId) {
  return prisma.authChallenge
    .update({ where: { id: challengeId }, data: { attempts: { increment: 1 } }, select: { attempts: true } })
    .catch(() => null)
}

export function invalidateChallenge(challengeId) {
  return prisma.authChallenge
    .update({ where: { id: challengeId }, data: { invalidatedAt: new Date() } })
    .catch(() => null)
}

export function markEmailVerified(accountId) {
  return prisma.account.update({
    where: { id: accountId },
    data: { emailVerifiedAt: new Date(), status: 'ACTIVE' },
    select: { id: true, status: true, emailVerifiedAt: true },
  })
}

/**
 * Undoes a signup whose verification code could not be delivered.
 *
 * The account row is removed only when it has never been verified and has no
 * other sessions, so this can never delete a real, working account.
 */
export function discardRegistration(challengeId, accountId) {
  return prisma.$transaction(async (tx) => {
    await tx.authChallenge.deleteMany({ where: { id: challengeId } })

    const account = await tx.account.findUnique({
      where: { id: accountId },
      select: { emailVerifiedAt: true, _count: { select: { sessions: true, memberships: true } } },
    })

    if (!account || account.emailVerifiedAt || account._count.sessions > 0 || account._count.memberships > 0) {
      return false
    }

    await tx.authChallenge.deleteMany({ where: { accountId } })
    await tx.account.delete({ where: { id: accountId } })
    return true
  })
}

export function createSetupSession(accountId, tokenHash, expiresAt) {
  return prisma.session.create({
    data: { accountId, tokenHash, portal: 'ORGANISATION', kind: 'SETUP', expiresAt },
    select: { id: true, expiresAt: true },
  })
}

/**
 * The account and its organisation, as login needs them.
 *
 * `passwordHash` is selected deliberately: the caller has to check it, and the
 * service strips it before anything is returned. Selecting it here rather than
 * in a second query keeps the "does this account exist" and "does this password
 * match" steps on one row.
 */
export function findAccountForSignIn({ email, username }) {
  const identifier = username ?? email
  return prisma.account.findUnique({
    where: email || identifier.includes('@') ? { email: identifier } : { username: identifier },
    select: {
      platformRole: {
        select: {
          adminId: true,
          role: true,
          activatedAt: true,
          suspendedAt: true,
          revokedAt: true,
          customerAccessPreserved: true,
          passwordHash: true,
          grantedPermissions: true,
          revokedPermissions: true,
        },
      },
      id: true,
      email: true,
      username: true,
      publicId: true,
      firstName: true,
      lastName: true,
      phoneNumber: true,
      jobTitle: true,
      profilePhotoUrl: true,
      status: true,
      passwordHash: true,
      emailVerifiedAt: true,
    },
  })
}

/**
 * The organisation a signed-in account belongs to, for the client to resume on.
 *
 * An account can hold several memberships, and the one that should open after
 * sign-in is the organisation they own.
 *
 * Sorted in memory, not by the database: `role` is a Postgres enum declared
 * OWNER first, but `orderBy` on it sorts by the enum's declared order in some
 * drivers and alphabetically in others, and alphabetical puts ADMIN before
 * OWNER. Ranking explicitly removes that doubt. The membership count is tiny,
 * so doing it here costs nothing.
 */
const roleRank = { OWNER: 0, ADMIN: 1, MANAGER: 2, STAFF: 3, VIEWER: 4 }

export function findAccountMemberships(accountId) {
  return prisma.organisationMembership.findMany({
    where: { accountId },
    orderBy: { createdAt: 'asc' },
    select: {
      publicId: true,
      role: true,
      status: true,
      organisation: { select: { id: true, publicId: true, name: true, onboarding: { select: { nextStep: true } } } },
    },
  })
}

export async function findPrimaryMembership(accountId) {
  const memberships = await prisma.organisationMembership.findMany({
    where: { accountId, status: 'ACTIVE', organisation: { isInternal: false } },
    orderBy: { createdAt: 'asc' },
    select: {
      publicId: true,
      role: true,
      organisation: {
        select: {
          id: true,
          publicId: true,
          tenantId: true,
          name: true,
          onboarding: { select: { nextStep: true } },
        },
      },
    },
  })

  return memberships.sort(
    (a, b) => (roleRank[a.role] ?? Number.MAX_SAFE_INTEGER) - (roleRank[b.role] ?? Number.MAX_SAFE_INTEGER),
  )[0] ?? null
}

/**
 * Issues a full sign-in session.
 *
 * `kind: 'AUTHENTICATED'` is the security boundary: organisation registration
 * checks for a SETUP session, so a full login cannot be used to create extra
 * tenants, and a SETUP session cannot be used as a full login. The kinds are
 * not interchangeable and this is the only place that mints the stronger one.
 */
export function createAuthenticatedSession(accountId, tokenHash, expiresAt) {
  return prisma.session.create({
    data: { accountId, tokenHash, portal: 'ORGANISATION', kind: 'AUTHENTICATED', accessMode: 'STANDARD', expiresAt },
    select: { id: true, expiresAt: true },
  })
}

export function createAdminPreviewSession(accountId, organisationId, tokenHash, expiresAt) {
  return prisma.session.create({
    data: {
      accountId,
      organisationId,
      tokenHash,
      portal: 'ORGANISATION',
      kind: 'AUTHENTICATED',
      accessMode: 'ADMIN_PREVIEW',
      expiresAt,
    },
    select: { id: true, expiresAt: true },
  })
}

/**
 * Revokes every other sign-in session for an account on the Organisation Portal.
 *
 * Run after a successful login when the password was the thing being proven:
 * it evicts any session an attacker may already hold. The session just created
 * is excluded by id, so the caller is not logged out of their own request, and
 * Platform Admin Portal sessions remain isolated.
 */
export function revokeOtherSessions(accountId, keepSessionId) {
  return prisma.session.updateMany({
    where: { accountId, portal: 'ORGANISATION', id: { not: keepSessionId }, revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export function recordSignIn(accountId) {
  return prisma.account
    .update({ where: { id: accountId }, data: { updatedAt: new Date() }, select: { id: true } })
    .catch(() => null)
}

/**
 * The account fields the session lookup returns.
 *
 * Separate from findAccountForSignIn because this path must never load a
 * password hash: nothing here compares a password, and a hash in memory on a
 * refresh request is a liability with no upside.
 */
export function findAccountProfile(accountId) {
  return prisma.account.findUnique({
    where: { id: accountId },
    select: {
      id: true,
      email: true,
      username: true,
      publicId: true,
      firstName: true,
      lastName: true,
      phoneNumber: true,
      jobTitle: true,
      profilePhotoUrl: true,
      status: true,
      emailVerifiedAt: true,
      platformRole: {
        select: {
          adminId: true,
          role: true,
          activatedAt: true,
          suspendedAt: true,
          revokedAt: true,
          customerAccessPreserved: true,
          grantedPermissions: true,
          revokedPermissions: true,
        },
      },
    },
  })
}

export function findAccountByUsername(username) {
  return prisma.account.findUnique({ where: { username }, select: { id: true } })
}

export function changeAccountPassword(accountId, passwordHash) {
  return prisma.account.update({
    where: { id: accountId },
    data: { passwordHash, updatedAt: new Date() },
    select: { id: true, email: true },
  })
}

export function updateAccountProfile(accountId, profile) {
  return prisma.account.update({
    where: { id: accountId },
    data: { firstName: profile.firstName, lastName: profile.lastName, phoneNumber: profile.phoneNumber,
      ...(profile.username === undefined ? {} : { username: profile.username }),
      ...(profile.jobTitle === undefined ? {} : { jobTitle: profile.jobTitle || null }),
    },
    select: { publicId: true, email: true, username: true, firstName: true, lastName: true, phoneNumber: true, jobTitle: true, profilePhotoUrl: true },
  })
}
