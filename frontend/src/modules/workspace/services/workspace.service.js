import { getJson } from '../../../services/apiClient.js'
import { getOrganisationOnboarding } from '../../organisation-onboarding/services/organisationApi.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import { arrangements, nonEmptyString, subscriptionStatusLabels } from '../../subscriptions/services/subscriptionLifecycle.js'

const unavailable = 'We couldn’t load the workspace details. Try again in a moment.'

function validSandboxWorkspace(workspace, organisationId) {
  const { organisation, accessMode, entitlements, subscription } = workspace ?? {}
  return accessMode === 'ADMIN_PREVIEW' &&
    organisation?.id === organisationId &&
    nonEmptyString(organisation.name) &&
    organisation.isInternal === true &&
    organisation.subscriptionExempt === true &&
    Array.isArray(entitlements?.moduleCodes) &&
    entitlements.moduleCodes.every(code => typeof code === 'string') &&
    subscription?.subscriptionExempt === true &&
    subscription?.billingExempt === true &&
    subscription?.accessGranted === true
}

function validWorkspace(workspace, organisationId) {
  if (workspace?.accessMode === 'ADMIN_PREVIEW') {
    return validSandboxWorkspace(workspace, organisationId)
  }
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

export async function getOrganisationWorkspace(organisationId, signal, { adminPreview = false } = {}) {
  if (!adminPreview) {
    const { nextStep } = await getOrganisationOnboarding(organisationId, { signal })
    if (nextStep !== 'COMPLETE') return null
  }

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

/**
 * @typedef {{ id: string, title: string, description?: string, status?: string, category?: string, dueAt?: string, applicationId?: string }} WorkspaceItem
 */

/**
 * @param {string} organisationId
 * @param {'work' | 'spaces'} resource
 * @param {AbortSignal} signal
 * @returns {Promise<WorkspaceItem[] | null>}
 */
export async function getWorkspaceItems(organisationId, resource, signal) {
  const response = await getJson(`/api/organisations/${encodeURIComponent(organisationId)}/workspace/${resource}`, {
    signal, cache: 'no-store', sessionRequired: true,
  })
  if ([403, 404, 501].includes(response.status)) return null
  if (!response.ok) throw Object.assign(new Error(unavailable), { status: response.status })

  const result = await response.json().catch(() => null)
  if (!Array.isArray(result?.items) || !result.items.every(item => nonEmptyString(item?.id) && nonEmptyString(item?.title))) {
    throw new Error(unavailable)
  }
  return result.items.map(({ id, title, ...details }) => ({
    id, title, ...Object.fromEntries(['description', 'status', 'category', 'dueAt', 'applicationId'].flatMap(key =>
      typeof details[key] === 'string' ? [[key, details[key]]] : [])),
  }))
}
