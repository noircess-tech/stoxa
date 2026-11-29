import { getJson } from '../../../services/apiClient.js'
import { getOrganisationOnboarding } from '../../organisation-onboarding/services/organisationApi.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'

import { arrangements, nonEmptyString, subscriptionStatusLabels } from '../../subscriptions/services/subscriptionLifecycle.js'

const unavailable = 'We couldn’t load the workspace details. Try again in a moment.'

function validWorkspace(workspace, organisationId) {
  const { organisation, subscription } = workspace ?? {}
  return organisation?.id === organisationId &&
    nonEmptyString(organisation.name) && nonEmptyString(subscription?.planName) &&
    Object.hasOwn(subscriptionStatusLabels, subscription.status) &&
    (Object.values(billingCycles).includes(subscription.billingCycle) ||
      (subscription.arrangement === arrangements.complimentary && subscription.billingCycle == null)) &&
    (subscription.arrangement == null || Object.values(arrangements).includes(subscription.arrangement)) &&
    (subscription.status !== 'ACTIVE_TRIAL' || subscription.arrangement === arrangements.trial) &&
    (subscription.status !== 'ACTIVE_COMPLIMENTARY' || subscription.arrangement === arrangements.complimentary) &&
    Number.isSafeInteger(subscription.includedUsers) && subscription.includedUsers >= 0 &&
    Array.isArray(subscription.moduleCodes) && subscription.moduleCodes.every(code => typeof code === 'string')
}

export async function getOrganisationWorkspace(organisationId, signal) {
  const { nextStep } = await getOrganisationOnboarding(organisationId, { signal })
  if (nextStep !== 'COMPLETE') return null

  const response = await getJson(`/api/organisations/${encodeURIComponent(organisationId)}/workspace`, {
    signal,
    cache: 'no-store',
    sessionRequired: true,
  })
  if (!response.ok) throw Object.assign(new Error(unavailable), { status: response.status })

  const workspace = await response.json().catch(() => null)
  if (!validWorkspace(workspace, organisationId)) throw new Error(unavailable)
  return workspace
}
