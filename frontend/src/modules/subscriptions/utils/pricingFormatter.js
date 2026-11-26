import { getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'

export const billingCycles = {
  monthly: 'MONTHLY',
  annual: 'ANNUAL',
}

export function getSubscriptionPrice(monthlyPriceMinor, cycle) {
  const annual = cycle === billingCycles.annual
  const subtotalMinor = annual ? monthlyPriceMinor * 12 : monthlyPriceMinor
  const totalMinor = annual ? getAnnualPriceMinor(monthlyPriceMinor) : subtotalMinor

  return {
    cycleLabel: annual ? 'Annual' : 'Monthly',
    period: annual ? 'year' : 'month',
    subtotalMinor,
    discountMinor: subtotalMinor - totalMinor,
    totalMinor,
  }
}
