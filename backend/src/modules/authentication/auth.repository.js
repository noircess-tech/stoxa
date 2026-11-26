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
