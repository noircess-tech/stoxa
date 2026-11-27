import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseContactMessage, parseWaitlistEmail } from './public.validation.js'
import * as service from './public.service.js'

export const submitContact = asyncHandler(async (request, response) => {
  const details = parseContactMessage(request.body)
  const result = await service.submitContactMessage(details)
  response.status(202).json(result)
})

export const joinWaitlist = asyncHandler(async (request, response) => {
  const { email } = parseWaitlistEmail(request.body)
  const result = await service.joinWaitlist({ email })
  response.status(202).json(result)
})
