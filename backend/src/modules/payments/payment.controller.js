import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseQuoteQuery, parseStartPayment } from './payment.validation.js'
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
