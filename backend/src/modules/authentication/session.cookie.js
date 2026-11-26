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
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice(7).trim()
    if (token !== '') return token
  }

  const cookie = request.cookies?.[SESSION_COOKIE]
  return typeof cookie === 'string' && cookie !== '' ? cookie : null
}

export function clearSessionCookie(response) {
  response.clearCookie(SESSION_COOKIE, { httpOnly: true, secure: env.isProduction, sameSite: 'lax', path: '/' })
}
