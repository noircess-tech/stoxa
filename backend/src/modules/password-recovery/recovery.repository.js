import { prisma } from '../../config/database.js'

/**
 * Recovery reads and writes.
 *
 * Recovery reuses AuthChallenge rather than a table of its own: the challenge
 * already carries purpose, expiry, attempt counting and single-use semantics,
 * all of which a reset needs identically. A second table would mean a second
 * implementation of "a code that can only be used once".
 */

export function findAccountIdByEmail(email) {
  return prisma.account.findUnique({ where: { email, OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] }, select: { id: true } })
}

export function createRecoveryChallenge(accountId, verifier, expiresAt) {
  return prisma.authChallenge.create({
    data: {
      accountId,
      portal: 'ORGANISATION',
      purpose: 'RECOVERY',
      verifier,
      expiresAt,
    },
    select: { id: true, expiresAt: true },
  })
}

export function setChallengeVerifier(challengeId, verifier) {
  return prisma.authChallenge.update({ where: { id: challengeId, account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } }, data: { verifier } })
}

export function findRecoveryChallenge(challengeId) {
  return prisma.authChallenge.findUnique({
    where: { id: challengeId, account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } },
    select: {
      id: true,
      accountId: true,
      purpose: true,
      attempts: true,
      createdAt: true,
      expiresAt: true,
      consumedAt: true,
      invalidatedAt: true,
      verifier: true,
    },
  })
}

/**
 * Burns any other live recovery challenge for the account and issues a new one.
 *
 * One transaction so a resend cannot leave two working codes alive at once.
 */
export function replaceRecoveryChallenge(challengeId, accountId, verifier, expiresAt) {
  return prisma.$transaction(async (tx) => {
    const updated = await tx.authChallenge.updateMany({
      where: { id: challengeId, accountId, purpose: 'RECOVERY', consumedAt: null, invalidatedAt: null },
      data: { invalidatedAt: new Date() },
    })

    if (updated.count === 0) return null

    return tx.authChallenge.create({
      data: { accountId, portal: 'ORGANISATION', purpose: 'RECOVERY', verifier, expiresAt },
      select: { id: true, expiresAt: true },
    })
  })
}

export function consumeChallenge(challengeId, now) {
  return prisma.authChallenge.updateMany({
    where: { id: challengeId, consumedAt: null, invalidatedAt: null, expiresAt: { gt: now } },
    data: { consumedAt: now },
  })
}

export function recordFailedAttempt(challengeId) {
  return prisma.authChallenge
    .update({ where: { id: challengeId, account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } }, data: { attempts: { increment: 1 } }, select: { attempts: true } })
    .catch(() => null)
}

export function invalidateChallenge(challengeId) {
  return prisma.authChallenge
    .update({ where: { id: challengeId, account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } }, data: { invalidatedAt: new Date() } })
    .catch(() => null)
}

/**
 * Replaces the customer password and revokes every live organisation session.
 *
 * Revoking sessions is the whole point of a reset: if someone else is signed in
 * to the account, changing the password must throw them out. Leaving their
 * sessions alive would let an attacker who already had access keep it.
 * Linked platform sessions use an independent credential and are not revoked.
 */
export function completeReset(accountId, passwordHash) {
  return prisma.$transaction(async (tx) => {
    await tx.account.update({
      where: { id: accountId },
      data: { passwordHash },
      select: { id: true },
    })

    const revoked = await tx.session.updateMany({
      where: { accountId, portal: 'ORGANISATION', revokedAt: null },
      data: { revokedAt: new Date() },
    })

    return { sessionsRevoked: revoked.count }
  })
}

export function findAccountEmailById(accountId) {
  return prisma.account
    .findUnique({ where: { id: accountId }, select: { email: true } })
    .then((row) => row?.email ?? null)
}

/**
 * Finds the challenge that a reset token belongs to.
 *
 * The token is never stored: only its HMAC is, in the challenge's verifier
 * column. So the lookup is by hash, and a token that was never issued simply
 * matches nothing.
 *
 * Scoped to purpose RECOVERY so a token cannot be found through a challenge of
 * another kind that happens to share a hash.
 */
export function findRecoveryChallengeByVerifier(verifier) {
  return prisma.authChallenge.findFirst({
    where: { verifier, portal: 'ORGANISATION', purpose: 'RECOVERY', account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } },
    select: {
      id: true,
      accountId: true,
      purpose: true,
      consumedAt: true,
      invalidatedAt: true,
      expiresAt: true,
    },
  })
}
