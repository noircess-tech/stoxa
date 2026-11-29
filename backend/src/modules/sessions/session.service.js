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
 * The token is reused, not regenerated: it identifies the same row, and a new
 * token would be a new session, throwing the user out of their other tabs.
 *
 * The caller must re-send the cookie with the new expiry. The cookie carries
 * `expires`, and the browser drops it on that schedule regardless of what the
 * row now says. Extending the row alone leaves a stale cookie that expires on
 * the original schedule -- which is what the client sees as being signed out
 * while the server still considers the session live. `expiresAt` is returned
 * so the controller can set the cookie, not just report the new time.
 */
export async function refresh(session) {
  const expiresAt = new Date(Date.now() + env.sessionTtlMinutes * 60 * 1000)
  const extended = await repository.extendSession(session.id, expiresAt)

  return { expiresAt: extended.expiresAt }
}
