import { asyncHandler } from '../../utils/asyncHandler.js'
import { csrfTokenFor } from '../../middleware/csrf.js'
import { clearSessionCookie } from '../authentication/session.cookie.js'
import * as service from './session.service.js'

/**
 * Sign-out answers 204, which is what the client checks for. A 401 is also
 * accepted there, so an already-expired session does not surface as an error
 * when the user is trying to leave.
 */
export const signOut = asyncHandler(async (request, response) => {
  await service.signOut(request.session)
  clearSessionCookie(response)
  response.status(204).end()
})

/**
 * The list is read, so no CSRF check; each entry says whether it is the caller's
 * own session so the screen can mark it and refuse to revoke it.
 */
export const list = asyncHandler(async (request, response) => {
  const result = await service.list(request.session)
  response.status(200).json(result)
})

export const revoke = asyncHandler(async (request, response) => {
  await service.revoke(request.session, request.params.sessionId)
  response.status(204).end()
})

/**
 * Session renewal. Returns the new expiry and a CSRF token bound to the same
 * session token, which does not change — see the note in the service.
 */
export const refresh = asyncHandler(async (request, response) => {
  const result = await service.refresh(request.session)
  response.status(200).json({
    ...result,
    csrfToken: csrfTokenFor(request.session.token),
  })
})
