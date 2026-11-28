import { notFound } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import * as repository from './session.repository.js'

/**
 * Ends the caller's own session.
 *
 * The cookie is cleared as well as the row revoked. Revoking alone would leave
 * a stale cookie in the browser, and the client would keep presenting a token
 * the server ignores — which looks like "sign out didn't work" on the next
 * request rather than a clean sign-out.
 */
export async function signOut(session) {
  await repository.revokeSession(session.id, session.account.id)
  return { clearCookie: true }
}

/**
 * Every live session for the account.
 *
 * `kind` is deliberately not returned: whether a session was created by a setup
 * step or a full login is an internal distinction, and exposing it invites the
 * client to reason about it.
 */
export async function list(session) {
  const rows = await repository.listSessions(session.account.id)

  return {
    sessions: rows.map((row) => ({
      id: row.id,
      current: row.id === session.id,
      createdAt: row.createdAt.toISOString(),
      lastSeenAt: row.lastSeenAt.toISOString(),
      expiresAt: row.expiresAt.toISOString(),
    })),
  }
}

/**
 * Revokes one of the account's other sessions.
 *
 * The count is checked so a wrong id is a 404 rather than a silent success: a
 * 204 for an id that does not exist would tell the caller their revoke worked
 * when nothing happened.
 */
export async function revoke(session, sessionId) {
  const result = await repository.revokeSession(sessionId, session.account.id)

  if (result.count === 0) {
    throw notFound('SESSION_NOT_FOUND', 'That session has already ended.')
  }

  return { revoked: true }
}

/**
 * Extends the current session's life.
 *
 * The token is reused, not reissued, because rotating it would sign the user out
 * of every other tab. A revoked or expired session cannot be extended: the
 * caller has already been authenticated by middleware, so reaching here means
 * the session was live at that moment, but the update is still guarded against
 * the row being revoked in the meantime.
 */
export async function refresh(session) {
  const expiresAt = new Date(Date.now() + env.sessionTtlMinutes * 60 * 1000)
  const extended = await repository.extendSession(session.id, expiresAt)

  return { sessionExpiresAt: extended.expiresAt.toISOString() }
}
