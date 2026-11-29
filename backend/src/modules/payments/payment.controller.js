import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseQuoteQuery, parseStartPayment, parseChargeOtp } from './payment.validation.js'
import * as service from './payment.service.js'

/**
 * Every handler reads the organisation from requireOrganisation, never from the
 * path, so the id has already been proven to belong to the caller.
 */

export const quote = asyncHandler(async (request, response) => {
  const query = parseQuoteQuery(request.query)
  response.status(200).json(service.quote(query))
})

export const start = asyncHandler(async (request, response) => {
  const input = parseStartPayment(request.body)
  const payment = await service.start(
    request.organisation.id,
    request.account.email,
    input,
  )
  response.status(201).json(payment)
})

export const status = asyncHandler(async (request, response) => {
  const payment = await service.status(request.params.paymentId, request.organisation.id)
  response.status(200).json(payment)
})

/**
 * The OTP step of a direct charge.
 *
 * POST rather than PATCH because it moves money: submitting a code authorises
 * the provider to send the prompt. CSRF-protected for the same reason.
 */
export const submitOtp = asyncHandler(async (request, response) => {
  const { otp } = parseChargeOtp(request.body)
  const payment = await service.submitOtp(
    request.params.paymentId,
    request.organisation.id,
    otp,
  )
  response.status(200).json(payment)
})
