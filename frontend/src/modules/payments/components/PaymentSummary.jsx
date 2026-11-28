import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Card from '../../../components/ui/Card.jsx'
import { getSubscriptionPrice } from '../../subscriptions/utils/pricingFormatter.js'

export default function PaymentSummary({ plan, billingCycle, quote }) {
  const { totalMinor, cycleLabel } = getSubscriptionPrice(plan.monthlyPriceMinor, billingCycle, plan.annualDiscountBps)

  return (
    <Card as="section" surface="raised" aria-labelledby="payment-summary-title">
      <h2 id="payment-summary-title" className="font-bold text-heading">Payment summary</h2>
      <dl className="mt-4 grid gap-3 text-sm">
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt>Plan</dt><dd className="font-semibold text-heading">{plan.name}</dd>
        </div>
        <div className="flex flex-wrap items-baseline justify-between gap-x-3">
          <dt>Billing cycle</dt><dd className="font-semibold text-heading">{cycleLabel}</dd>
        </div>
        <div className="mt-1 flex flex-wrap items-baseline justify-between gap-x-3 border-t border-accent/35 pt-3">
          <dt className="font-semibold text-heading">{quote ? 'Amount due' : 'Estimated total'}</dt>
          <dd aria-live="polite" className="text-xl font-bold tabular-nums text-heading">
            {formatKes(quote?.amountMinor ?? totalMinor)}
          </dd>
        </div>
      </dl>
    </Card>
  )
}
