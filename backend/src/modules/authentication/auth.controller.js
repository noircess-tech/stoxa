import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseOrThrow } from './validation.js'
import { parseSignup, parseChallengeId, parseVerification, parseSignIn, parseProfile } from './auth.validation.js'
import * as service from './auth.service.js'
import { findAccountForSignIn } from './auth.repository.js'
import { setSessionCookie } from './session.cookie.js'
import { csrfTokenFor } from '../../middleware/csrf.js'

export const signup = asyncHandler(async (request, response) => {
  const input = parseOrThrow(parseSignup(request.body))
  const result = await service.signup(input)
  response.status(202).json(result)
})

export const resend = asyncHandler(async (request, response) => {
  const { challengeId } = parseOrThrow(parseChallengeId(request.body))
  const result = await service.resend(challengeId)
  response.status(202).json(result)
})

export const verify = asyncHandler(async (request, response) => {
  const { challengeId, code } = parseOrThrow(parseVerification(request.body))
  const { body, sessionToken, sessionExpiresAt } = await service.verifyEmail(challengeId, code)

  setSessionCookie(response, sessionToken, sessionExpiresAt)

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(sessionToken),
    // Echoed for the mobile client, which cannot use the cookie.
    sessionToken,
    sessionExpiresAt: sessionExpiresAt.toISOString(),
  })
})

/**
 * Sign-in issues the same two pieces the verify step does: an HttpOnly cookie
 * for the browser, and the token plus CSRF value in the body for the mobile
 * client. Keeping the shapes identical means the client has one session model.
 */
export const prepareSignIn = asyncHandler(async (request, response, next) => {
  const input = parseOrThrow(parseSignIn(request.body))
  response.locals.signIn = { input, account: await findAccountForSignIn(input) }
  next()
})

export const signIn = asyncHandler(async (request, response) => {
  const { input, account } = response.locals.signIn
  const { body, sessionToken, sessionExpiresAt } = await service.signIn(input, account)

  setSessionCookie(response, sessionToken, sessionExpiresAt)

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(sessionToken),
    sessionToken,
    sessionExpiresAt: sessionExpiresAt.toISOString(),
  })
})

/**
 * GET /session — what the client calls on a fresh page load.
 *
 * Returns the same field set as sign-in so the client has one parser, plus the
 * recomputed CSRF token, which is not persisted anywhere and is therefore lost
 * on refresh. The session token itself is deliberately not echoed: the caller
 * already holds it in the cookie, and repeating it in a body widens the places
 * it can leak.
 */
export const session = asyncHandler(async (request, response) => {
  const body = await service.currentSession(request.session)

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(request.session.token),
  })
})

export const memberships = asyncHandler(async (request, response) => {
  const memberships = await service.listMemberships(request.account.id)
  response.set('Cache-Control', 'no-store').json({ memberships })
})

export const updateProfile = asyncHandler(async (request, response) => {
  const input = parseOrThrow(parseProfile(request.body))
  response.status(200).json(await service.updateProfile(request.session, input))
})
