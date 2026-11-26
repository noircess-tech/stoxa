import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseOrThrow } from './validation.js'
import { parseSignup, parseChallengeId, parseVerification } from './auth.validation.js'
import * as service from './auth.service.js'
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
