import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Card from '../../../components/ui/Card.jsx'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'

export default function SubscriptionDetailsCard({ planName, billingCycle, amountMinor, trial }) {
  return (
    <Card as="section" surface="raised" aria-labelledby="activation-summary">
      <h2 id="activation-summary" className="font-bold text-heading">Subscription summary</h2>
      <dl className="mt-3 grid gap-2.5 text-sm">
        {planName && <div className="flex flex-wrap justify-between gap-x-3">
          <dt>Plan</dt><dd className="font-semibold text-heading">{planName}</dd>
        </div>}
        {billingCycle && <div className="flex flex-wrap justify-between gap-x-3">
          <dt>Billing cycle</dt><dd className="font-semibold text-heading">{billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'}</dd>
        </div>}
        <div className="flex flex-wrap justify-between gap-x-3">
          <dt>{trial ? 'Trial subscription fee' : 'Amount paid'}</dt>
          <dd className="font-semibold text-heading">{trial ? 'KES 0.00' : formatKes(amountMinor)}</dd>
        </div>
      </dl>
    </Card>
  )
}
