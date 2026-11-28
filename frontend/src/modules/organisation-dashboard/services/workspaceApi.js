import { getJson } from '../../../services/apiClient.js'
import { getOrganisationOnboarding } from '../../organisation-onboarding/services/organisationApi.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'

export const subscriptionStatusLabels = {
  ACTIVE: 'Active',
  PENDING_PAYMENT: 'Pending payment',
  SUSPENDED: 'Suspended',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
}

const unavailable = 'We couldn’t load the workspace details. Try again in a moment.'

function validWorkspace(workspace, organisationId) {
  const { organisation, subscription } = workspace ?? {}
  return organisation?.id === organisationId &&
    typeof organisation.name === 'string' && Boolean(organisation.name.trim()) &&
    typeof subscription?.planName === 'string' && Boolean(subscription.planName.trim()) &&
    Object.hasOwn(subscriptionStatusLabels, subscription.status) &&
    Object.values(billingCycles).includes(subscription.billingCycle) &&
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
