import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseOrThrow } from '../authentication/validation.js'
import {
  parseRecoveryRequest,
  parseRecoveryResend,
  parseRecoveryVerify,
  parseRecoveryComplete,
} from './recovery.validation.js'
import * as service from './recovery.service.js'

/**
 * All four answer with the status codes the client already checks for:
 * request and resend 202, verify 200, complete 204.
 */
export const request = asyncHandler(async (request, response) => {
  const { email } = parseOrThrow(parseRecoveryRequest(request.body))
  response.status(202).json(await service.request(email))
})

export const resend = asyncHandler(async (request, response) => {
  const { challengeId } = parseOrThrow(parseRecoveryResend(request.body))
  response.status(202).json(await service.resend(challengeId))
})

export const verify = asyncHandler(async (request, response) => {
  const { challengeId, code } = parseOrThrow(parseRecoveryVerify(request.body))
  const result = await service.verify(challengeId, code)

  response.status(200).json({
    resetToken: result.resetToken,
    expiresAt: result.expiresAt.toISOString(),
    nextStep: 'SET_NEW_PASSWORD',
  })
})

export const complete = asyncHandler(async (request, response) => {
  const { resetToken, password } = parseOrThrow(parseRecoveryComplete(request.body))
  await service.complete(resetToken, password)
  response.status(204).end()
})
