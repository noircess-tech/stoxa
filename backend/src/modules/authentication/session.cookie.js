import { env } from '../../config/env.js'

/**
 * The web client keeps the session in an HttpOnly cookie and echoes the CSRF
 * token from the verify response in an `X-CSRF-Token` header
 * (see frontend/src/modules/authentication/services/authApi.js).
 *
 * The mobile client has no cookie jar, so the same token is also returned in
 * the JSON body. Accepting both keeps one backend for both clients without
 * weakening the cookie path.
 */
export const SESSION_COOKIE = env.sessionCookieName

export function setSessionCookie(response, token, expiresAt) {
  response.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.isProduction,
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export function readSessionToken(request) {
  const header = request.get('authorization')
  if (header !== undefined) {
    const match = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(header)
    return match ? match[1] : null
  }

  const cookie = request.cookies?.[SESSION_COOKIE]
  return typeof cookie === 'string' && cookie !== '' ? cookie : null
}

export function clearSessionCookie(response) {
  response.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: env.isProduction, sameSite: 'lax', path: '/' })
}
