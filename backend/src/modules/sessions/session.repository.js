import { prisma } from '../../config/database.js'

/**
 * Session management queries.
 *
 * Kept separate from the authentication repository because these operate on
 * sessions as first-class objects — listing, revoking — rather than as a side
 * effect of signing in.
 */

export function listSessions(accountId) {
  return prisma.session.findMany({
    where: { accountId, portal: 'ORGANISATION', revokedAt: null, expiresAt: { gt: new Date() } },
    orderBy: [{ lastSeenAt: 'desc' }, { createdAt: 'desc' }],
    select: {
      id: true,
      createdAt: true,
      lastSeenAt: true,
      expiresAt: true,
      kind: true,
    },
  })
}

export function findSession(sessionId) {
  return prisma.session.findUnique({
    where: { id: sessionId },
    select: { id: true, accountId: true, revokedAt: true },
  })
}

/**
 * Revokes one session, but only if it belongs to the account.
 *
 * The accountId is in the WHERE clause rather than checked beforehand, so a
 * session id from another account can never be revoked: the update matches
 * nothing. Doing it as a read-then-write would leave a window where the check
 * and the write disagree.
 */
export function revokeSession(sessionId, accountId) {
  return prisma.session.updateMany({
    where: { id: sessionId, accountId, portal: 'ORGANISATION', revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

export function revokeAllSessions(accountId) {
  return prisma.session.updateMany({
    where: { accountId, portal: 'ORGANISATION', revokedAt: null },
    data: { revokedAt: new Date() },
  })
}

/**
 * Slides a session's expiry without issuing a new token.
 *
 * Rotating the token on refresh would break every other tab the user has open,
 * so the same session is extended instead. The new expiry is returned so the
 * client can show an accurate countdown.
 */
export function extendSession(sessionId, expiresAt) {
  return prisma.session.update({
    where: { id: sessionId },
    data: { expiresAt, lastSeenAt: new Date() },
    select: { id: true, expiresAt: true },
  })
}
