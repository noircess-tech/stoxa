import { annualDiscountPercent } from '../../../../../shared/onboarding/plans.mjs'

export const billingCycles = {
  monthly: 'MONTHLY',
  annual: 'ANNUAL',
}

export function getSubscriptionPrice(monthlyPriceMinor, cycle, annualDiscountBps = annualDiscountPercent * 100) {
  const annual = cycle === billingCycles.annual
  const subtotalMinor = annual ? monthlyPriceMinor * 12 : monthlyPriceMinor
  const totalMinor = annual ? Math.round(subtotalMinor * (10000 - annualDiscountBps) / 10000) : subtotalMinor

  return {
    cycleLabel: annual ? 'Annual' : 'Monthly',
    period: annual ? 'year' : 'month',
    subtotalMinor,
    discountPercent: annualDiscountBps / 100,
    discountMinor: subtotalMinor - totalMinor,
    totalMinor,
  }
}
