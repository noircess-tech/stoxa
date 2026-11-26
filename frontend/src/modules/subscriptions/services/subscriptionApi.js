import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { getJson } from '../../../services/apiClient.js'

const planCodes = new Set(previewPlans.map(plan => plan.code))
const moduleLabels = new Map(previewPlans.flatMap(plan => (
  plan.modules.map(name => [name.toUpperCase().replaceAll(' ', '_'), name])
)))
const unavailable = 'We couldn’t load subscription plans. Try again in a moment.'

function validPlan(plan) {
  return planCodes.has(plan?.code) &&
    typeof plan.name === 'string' && Boolean(plan.name.trim()) &&
    plan.currency === 'KES' &&
    Number.isSafeInteger(plan.monthlyPriceMinor) && plan.monthlyPriceMinor >= 0 &&
    Number.isInteger(plan.annualDiscountBps) && plan.annualDiscountBps >= 0 && plan.annualDiscountBps <= 10000 &&
    Number.isSafeInteger(plan.includedUsers) && plan.includedUsers >= 0 &&
    Array.isArray(plan.moduleCodes) && plan.moduleCodes.every(code => moduleLabels.has(code))
}

export async function listSubscriptionPlans({ signal } = {}) {
  const response = await getJson('/api/subscription/plans', { signal, credentials: 'omit' })
  const plans = await response.json().catch(() => null)
  if (!response.ok || !Array.isArray(plans) || !plans.every(validPlan) ||
      new Set(plans.map(plan => plan.code)).size !== plans.length) {
    throw new Error(unavailable)
  }

  return plans.map(plan => ({ ...plan, modules: plan.moduleCodes.map(code => moduleLabels.get(code)) }))
}
