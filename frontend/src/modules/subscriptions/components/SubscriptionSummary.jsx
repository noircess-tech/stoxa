import { useId } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Card from '../../../components/ui/Card.jsx'
import { getSubscriptionPrice } from '../utils/pricingFormatter.js'

export default function SubscriptionSummary({ plan, cycle, trial = false, taxMode, configurable = false }) {
  const headingId = useId()
  const { cycleLabel, period, subtotalMinor, discountPercent, totalMinor: standardTotal } =
    getSubscriptionPrice(plan.monthlyPriceMinor, cycle, plan.annualDiscountBps)
  const totalMinor = cycle === 'ANNUAL' ? (plan.annualPriceMinor ?? standardTotal) : standardTotal
  const discountMinor = subtotalMinor - totalMinor

  return (
    <Card as="section" surface="raised" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-base font-bold text-heading">Subscription summary</h2>
      <dl className="mt-3 grid gap-2.5 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt>Plan</dt>
          <dd className="font-semibold text-heading">{plan.name}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt>Billing cycle</dt>
          <dd className="font-semibold text-heading">{cycleLabel}</dd>
        </div>
        {discountMinor > 0 && (
          <>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt>12 months at the monthly rate</dt>
              <dd className="font-semibold text-heading tabular-nums">{formatKes(subtotalMinor)}</dd>
            </div>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3">
              <dt>Annual savings ({discountPercent}%)</dt>
              <dd className="font-semibold text-heading tabular-nums">−{formatKes(discountMinor)}</dd>
            </div>
          </>
        )}
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-accent/35 pt-3">
          <dt className="font-semibold text-heading">{configurable ? 'Base subscription price' : trial ? 'Subscription price after trial' : 'Subscription total'}</dt>
          <dd aria-live="polite" aria-atomic="true" className="text-heading">
            <span className="text-xl font-bold tabular-nums">{formatKes(totalMinor)}</span> per {period}
            {['INCLUSIVE', 'EXCLUSIVE'].includes(taxMode) && <span className="block text-xs text-body">{taxMode === 'INCLUSIVE' ? 'Tax included' : 'Before tax'}</span>}
          </dd>
        </div>
      </dl>
    </Card>
  )
}
