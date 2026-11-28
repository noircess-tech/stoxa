import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { getJson, postJson } from '../../../services/apiClient.js'
import { billingCycles } from '../utils/pricingFormatter.js'

const planCodes = new Set(previewPlans.map(plan => plan.code))
const moduleLabels = new Map(previewPlans.flatMap(plan => (
  plan.modules.map(name => [name.toUpperCase().replaceAll(' ', '_'), name])
)))
const unavailable = 'We couldn’t load subscription plans. Try again in a moment.'

function validPlanDetails(plan) {
  return planCodes.has(plan?.code) &&
    typeof plan.name === 'string' && Boolean(plan.name.trim()) &&
    plan.currency === 'KES' &&
    Number.isSafeInteger(plan.monthlyPriceMinor) && plan.monthlyPriceMinor >= 0 &&
    Number.isInteger(plan.annualDiscountBps) && plan.annualDiscountBps >= 0 && plan.annualDiscountBps <= 10000 &&
    Number.isSafeInteger(plan.includedUsers) && plan.includedUsers >= 0
}

function validPlan(plan) {
  return validPlanDetails(plan) && Array.isArray(plan.moduleCodes) && plan.moduleCodes.every(code => moduleLabels.has(code))
}

export async function listSubscriptionPlans({ signal } = {}) {
  const response = await getJson('/api/subscription/plans', { signal, credentials: 'omit' })
  const plans = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(plans) || !plans.every(validPlan) ||
      new Set(plans.map(plan => plan.code)).size !== plans.length) {
    throw new Error(unavailable)
  }

  return plans.map(withModuleLabels)
}

function withModuleLabels(plan) {
  return { ...plan, modules: plan.moduleCodes.map(code => moduleLabels.get(code)) }
}

function subscriptionPath(organisationId) {
  return `/api/organisations/${encodeURIComponent(organisationId)}/subscription`
}

function parseSavedSelection(selection) {
  return validPlanDetails(selection?.plan) && Object.values(billingCycles).includes(selection.billingCycle) ? {
    plan: selection.plan, billingCycle: selection.billingCycle,
  } : null
}

export async function getSavedSubscription(organisationId, signal) {
  const response = await getJson(subscriptionPath(organisationId), { signal, cache: 'no-store', sessionRequired: true })
  const result = await response.json().catch(() => null)
  if (response.ok && result?.subscription === null) return null
  const selection = parseSavedSelection(result?.subscription)
  if (!response.ok || !selection) {
    throw Object.assign(new Error('We couldn’t load your saved subscription.'), { status: response.status })
  }
  return selection
}

export async function saveSubscriptionSelection(organisationId, planCode, billingCycle, csrfToken) {
  const unavailable = 'We couldn’t save your plan and billing cycle. Try again.'
  let response
  try {
    response = await postJson(subscriptionPath(organisationId), { planCode, billingCycle }, { csrfToken, sessionRequired: true })
  } catch (cause) {
    throw new Error(unavailable, { cause })
  }
  const result = await response.json().catch(() => null)
  const selection = parseSavedSelection(result)
  if (!response.ok || result?.organisationId !== organisationId || !selection || selection.plan.code !== planCode ||
      selection.billingCycle !== billingCycle) {
    if (response.status === 401 || response.status === 403) {
      throw new Error('Sign in again to save your subscription.')
    }
    throw new Error(unavailable)
  }
  return selection
}
