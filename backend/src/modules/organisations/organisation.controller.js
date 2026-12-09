import { asyncHandler } from '../../utils/asyncHandler.js'
import { recordAuditEvent } from '../../services/auditService.js'
import { parseOrganisationRegistration } from './organisation.validation.js'
import { parsePlanSelection } from './organisation.subscription.validation.js'
import { buildSandboxWorkspace } from './sandbox.service.js'
import * as service from './organisation.service.js'
import * as subscriptionService from './organisation.subscription.service.js'

export const register = asyncHandler(async (request, response) => {
  const details = parseOrganisationRegistration(request.body)
  const result = await service.register(request.session, details)
  response.status(201).json(result)
})

export const getOnboarding = asyncHandler(async (request, response) => {
  if (request.session?.accessMode === 'ADMIN_PREVIEW') {
    return response.status(200).json({
      nextStep: 'COMPLETE',
      accessMode: 'ADMIN_PREVIEW',
      onboardingRequired: false,
      bypass: true,
      payment: null,
    })
  }
  const result = await service.getOnboarding(request.account.id, request.params.organisationId)
  response.status(200).json(result)
})

/**
 * Both handlers read the organisation from requireOrganisation rather than
 * from the URL, so the id in the path has already been proven to belong to the
 * caller before either of these runs.
 */
export const getSubscription = asyncHandler(async (request, response) => {
  if (request.session?.accessMode === 'ADMIN_PREVIEW') {
    const sandbox = buildSandboxWorkspace(request.organisation, request.adminPreview.assignment)
    return response.status(200).json({ subscription: sandbox.subscription })
  }
  const result = await subscriptionService.getSubscription(request.organisation.id, { owner: request.membership.role === 'OWNER' })
  response.status(200).json(result)
})

/**
 * Trial eligibility for this organisation.
 *
 * Read-only and available to any active member: knowing whether a trial can be
 * started costs the organisation nothing. Starting the checkout is where the
 * OWNER gate belongs, and it already has one.
 */
export const getTrialOffer = asyncHandler(async (request, response) => {
  const result = await subscriptionService.getTrialOffer(request.organisation.id)
  response.status(200).json(result)
})

export const setSubscription = asyncHandler(async (request, response) => {
  const selection = parsePlanSelection(request.body)
  const result = await subscriptionService.setSubscription(request.organisation.id, selection)
  response.status(200).json(result)
})

/**
 * The dashboard payload. Membership is already resolved by requireOrganisation,
 * so a caller only ever reads a workspace they belong to.
 */
export const getWorkspace = asyncHandler(async (request, response) => {
  if (request.session?.accessMode === 'ADMIN_PREVIEW') {
    await recordAuditEvent({
      portal: 'ORGANISATION',
      action: 'ADMIN_SANDBOX_WORKSPACE_ACCESSED',
      actorAccountId: request.account.id,
      actorAdminId: request.adminPreview.assignment.adminId,
      organisationId: request.organisation.id,
      details: { role: request.adminPreview.assignment.role },
    }).catch(() => {})
    return response.status(200).json(buildSandboxWorkspace(request.organisation, request.adminPreview.assignment))
  }
  const result = await subscriptionService.getWorkspace(request.organisation.id, request.membership.role)
  response.status(200).json(result)
})
