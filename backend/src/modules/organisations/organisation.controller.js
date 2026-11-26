import { asyncHandler } from '../../utils/asyncHandler.js'
import { parseOrganisationRegistration } from './organisation.validation.js'
import * as service from './organisation.service.js'

export const register = asyncHandler(async (request, response) => {
  const details = parseOrganisationRegistration(request.body)
  const result = await service.register(request.session, details)
  response.status(201).json(result)
})

export const getOnboarding = asyncHandler(async (request, response) => {
  const result = await service.getOnboarding(request.account.id, request.params.organisationId)
  response.status(200).json(result)
})
