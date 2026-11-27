import { asyncHandler } from '../../utils/asyncHandler.js'
import * as service from './subscription.service.js'

/**
 * Public by design: this is the price list shown before signup, so it must not
 * require a session. The response is a bare array, which is what
 * subscriptionApi.js parses.
 */
export const listPlans = asyncHandler(async (_request, response) => {
  response.status(200).json(service.listPlans())
})
