import { getAnnualPriceMinor, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { capacityItems, tierIcons } from '../data/planPresentation.js'
import {
  calculateConfiguration,
  businessModules,
  configurableCapacityKeys,
  cycles,
  emptyConfiguration,
  maxPaymentMinor,
  priceFor,
  reconcileConfiguration,
} from '../data/subscriptionConfiguration.js'
import { trialMonths, trialVerificationAmountMinor } from './subscriptionLifecycle.js'
import { getSubscriptionPrice } from '../utils/pricingFormatter.js'

export const billingCycleOptions = [
  { value: 'MONTHLY', label: 'Monthly', period: 'month', shortPeriod: 'mo' },
  { value: 'ANNUAL', label: 'Annual', period: 'year', shortPeriod: 'yr' },
]

export function getBillingCycleMeta(billingCycle) {
  return billingCycleOptions.find(option => option.value === billingCycle) ?? billingCycleOptions[0]
}

export function publishedCatalogue(plans, trialVerificationAmountMinor) {
  if (!plans.length) return null
  const moduleNames = new Map(plans.flatMap(plan => plan.moduleCodes.map((code, index) => [code, plan.modules[index]])))
  return {
    enabled: false,
    trialVerificationAmountMinor,
    plans: plans.map(plan => ({ ...plan,
      audience: previewPlans.find(item => item.code === plan.code)?.audience,
      annualPriceMinor: getSubscriptionPrice(plan.monthlyPriceMinor, 'ANNUAL', plan.annualDiscountBps).totalMinor,
      capacity: { users: plan.includedUsers },
    })),
    modules: businessModules.map(module => ({ ...module, name: moduleNames.get(module.code) ?? module.name })),
    moduleAddons: [],
    capacityAddons: [],
    tax: { mode: null, rateBps: null },
  }
}

export function commonAnnualDiscount(plans) {
  const discount = plans[0]?.annualDiscountBps
  return discount > 0 && plans.every(plan => plan.annualDiscountBps === discount) ? discount / 100 : null
}

export function canPurchasePlan(catalogue, code, billingCycle) {
  if (!catalogue?.enabled) return true
  const { issues, gates } = calculateConfiguration(catalogue, emptyConfiguration(code, billingCycle))
  return issues.length === 0 && gates?.length === 0
}

export function getCapacitySliderBounds(included, currentTotal, unitMinor = 20000) {
  const min = Number.isSafeInteger(included) && included >= 0 ? included : 0
  const maxSafe = min + Math.floor(maxPaymentMinor / Math.max(1, unitMinor))
  const baseSpan = min >= 100 ? 250 : min >= 25 ? 100 : min >= 5 ? 50 : 25
  const sliderMax = Math.min(maxSafe, Math.max(min + baseSpan, Number.isSafeInteger(currentTotal) ? currentTotal : min))
  return { min, sliderMax, max: maxSafe }
}

export function switchPlanPreservingCapacity(catalogue, currentConfig, nextPlanCode) {
  const nextPlan = catalogue.plans.find(plan => plan.code === nextPlanCode)
  if (!nextPlan) return emptyConfiguration()

  const prevPlan = catalogue.plans.find(plan => plan.code === currentConfig?.planCode)
  const nextCapacity = {}

  for (const key of configurableCapacityKeys) {
    const prevIncluded = prevPlan?.capacity?.[key] ?? 0
    const prevAdditional = currentConfig?.capacity?.[key] ?? 0
    const prevTotal = prevIncluded + prevAdditional
    const nextIncluded = nextPlan.capacity?.[key] ?? 0
    nextCapacity[key] = Math.max(0, prevTotal - nextIncluded)
  }

  return reconcileConfiguration(catalogue, {
    ...currentConfig,
    planCode: nextPlanCode,
    capacity: nextCapacity,
  }, nextPlanCode)
}

export function updateTotalCapacity(catalogue, currentConfig, key, nextTotal) {
  if (!configurableCapacityKeys.includes(key)) return currentConfig
  const plan = catalogue.plans.find(item => item.code === currentConfig?.planCode)
  if (!plan) return currentConfig

  const included = plan.capacity?.[key] ?? 0
  const addon = catalogue.capacityAddons?.find(item => item.key === key)
  const unitMinor = addon ? priceFor(addon, currentConfig.billingCycle) : 20000
  const { max } = getCapacitySliderBounds(included, included, unitMinor)
  const parsed = typeof nextTotal === 'number' ? nextTotal : Number(nextTotal)
  if (!Number.isFinite(parsed)) return currentConfig

  const clampedTotal = Math.min(max, Math.max(included, Math.trunc(parsed)))
  const additional = Math.max(0, clampedTotal - included)

  return reconcileConfiguration(catalogue, {
    ...currentConfig,
    capacity: {
      ...currentConfig.capacity,
      [key]: additional,
    },
  })
}

export function resetCapacityToIncluded(catalogue, currentConfig) {
  const planCode = currentConfig?.planCode ?? catalogue.plans[0]?.code ?? 'STARTER'
  const billingCycle = cycles.includes(currentConfig?.billingCycle) ? currentConfig.billingCycle : 'MONTHLY'
  return reconcileConfiguration(catalogue, {
    planCode,
    billingCycle,
    moduleAddons: [],
    capacity: {},
  }, planCode)
}

export function hasAdditionalCapacity(configuration) {
  return configurableCapacityKeys.some(key => (configuration?.capacity?.[key] ?? 0) > 0)
}

export function buildSubscriptionSummary(safeCatalogue, configuration, { trial = false } = {}) {
  const safeConfig = reconcileConfiguration(safeCatalogue, configuration ?? emptyConfiguration())
  const plan = safeCatalogue.plans.find(item => item.code === safeConfig.planCode) ?? safeCatalogue.plans[0]
  const calculation = calculateConfiguration(safeCatalogue, safeConfig)
  const cycleMeta = getBillingCycleMeta(safeConfig.billingCycle)
  const TierIcon = tierIcons[plan.code]

  const capacities = capacityItems.map(({ key, label, Icon }) => {
    const line = calculation.capacityLines?.find(item => item.key === key)
    const included = line?.included ?? plan.capacity?.[key] ?? 0
    const additional = line?.quantity ?? 0
    const total = line?.final ?? included + additional
    const unitMinor = line?.unitMinor ?? priceFor(
      safeCatalogue.capacityAddons.find(addon => addon.key === key) ?? { monthlyPriceMinor: 0, annualPriceMinor: 0 },
      safeConfig.billingCycle,
    )
    const amountMinor = line?.amountMinor ?? additional * unitMinor
    const bounds = getCapacitySliderBounds(included, total, unitMinor)

    return {
      key,
      label,
      Icon,
      included,
      additional,
      total,
      unitMinor,
      amountMinor,
      ...bounds,
    }
  })

  const annualBaseFullMinor = plan.monthlyPriceMinor * 12
  const annualBaseDiscountedMinor = plan.annualPriceMinor ?? getAnnualPriceMinor(plan.monthlyPriceMinor)
  const baseAnnualSavingsMinor = safeConfig.billingCycle === 'ANNUAL'
    ? Math.max(0, annualBaseFullMinor - annualBaseDiscountedMinor)
    : 0

  const addOnCapacityLines = capacities
    .filter(item => item.additional > 0 && item.amountMinor > 0)
    .map(item => ({
      key: item.key,
      label: `Additional ${item.label.toLowerCase()}`,
      detail: `${item.additional} ×`,
      quantity: item.additional,
      amountMinor: item.amountMinor,
    }))

  const hasDefinedTax = calculation.taxMinor !== null && ['INCLUSIVE', 'EXCLUSIVE'].includes(safeCatalogue.tax?.mode)

  return {
    plan,
    TierIcon,
    configuration: safeConfig,
    calculation,
    cycleMeta,
    capacities,
    baseMinor: calculation.baseMinor,
    addOnCapacityLines,
    moduleLines: calculation.moduleLines ?? [],
    baseAnnualSavingsMinor,
    savingsMinor: calculation.savingsMinor ?? 0,
    tax: hasDefinedTax
      ? { mode: safeCatalogue.tax.mode, rateBps: safeCatalogue.tax.rateBps, amountMinor: calculation.taxMinor }
      : null,
    totalMinor: calculation.totalMinor,
    hasCustomCapacity: capacities.some(item => item.additional > 0),
    trial: trial ? {
      durationMonths: trialMonths,
      payableTodayMinor: trialVerificationAmountMinor,
      verificationMinor: trialVerificationAmountMinor,
      subscriptionTodayMinor: 0,
      recurringAfterTrialMinor: calculation.totalMinor,
    } : null,
  }
}
