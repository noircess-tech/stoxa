import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'
import { forbidden, unauthenticated } from '../utils/AppError.js'
import { readSessionToken } from '../modules/authentication/session.cookie.js'

/**
 * Double-submit CSRF.
 *
 * The session cookie is `SameSite=Lax`, which stops cross-site POSTs in modern
 * browsers. This is the second layer: the client must echo a token that is
 * derived from its session, which a cross-origin attacker cannot read.
 *
 * Requests authenticated with `Authorization: Bearer` are exempt — a bearer
 * token is never attached automatically by the browser, so it is not
 * forgeable cross-site. That keeps the mobile client working without a cookie.
 */
export function csrfTokenFor(sessionToken) {
  return createHmac('sha256', env.sessionPepper).update(`csrf:${sessionToken}`).digest('base64url')
}

export function csrfProtection(request, _response, next) {
  const authorization = request.get('authorization')
  if (typeof authorization === 'string' && /^Bearer [^\s]+$/.test(authorization) && request.session?.token === readSessionToken(request)) {
    return next()
  }

  const sessionToken = readSessionToken(request)
  if (!sessionToken) {
    return next(unauthenticated('UNAUTHENTICATED', 'Sign in to continue.'))
  }

  const presented = request.get('x-csrf-token')
  if (typeof presented !== 'string' || presented.trim() === '') {
    return next(forbidden('CSRF_TOKEN_MISSING', 'Your session could not be verified. Refresh and try again.'))
  }

  const expected = Buffer.from(csrfTokenFor(sessionToken))
  const received = Buffer.from(presented.trim())
  if (expected.length !== received.length || !timingSafeEqual(expected, received)) {
    return next(forbidden('CSRF_TOKEN_INVALID', 'Your session could not be verified. Refresh and try again.'))
  }

  return next()
}
