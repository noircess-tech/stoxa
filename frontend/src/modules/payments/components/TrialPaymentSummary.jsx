import Card from '../../../components/ui/Card.jsx'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import { validAmount } from '../services/paymentApi.js'
import { validDate } from '../../subscriptions/services/subscriptionLifecycle.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })

function trialDate(value) {
  return validDate(value) ? dateFormat.format(new Date(value)) : null
}

export default function TrialPaymentSummary({ plan, billingCycle, offer, quote }) {
  const dates = quote?.trial
  const terms = dates?.offer.terms ?? offer.terms
  const recurring = dates ? formatKes(dates.recurringAmountMinor) : 'Awaiting confirmed pricing'
  const verification = validAmount(dates?.verification?.amountMinor) ? dates.verification.amountMinor : null
  const details = [
    ['Plan', plan.name],
    ['Billing cycle', billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'],
    ['Standard subscription price', recurring],
    ['Trial duration', `${offer.durationMonths} calendar months`],
    ['Trial discount', `${offer.discountBps / 100}%`],
    // The verification charge is real money, so it is listed rather than hidden
    // behind "KES 0.00". The summary must state what leaves the customer's card.
    ['Card verification charge today', verification ? formatKes(verification) : 'Awaiting confirmed pricing'],
    ['Refunded after verification', 'Full amount'],
    ...(trialDate(dates?.startAt) ? [['Trial starts', trialDate(dates.startAt)]] : []),
    ...(trialDate(dates?.expiresAt) ? [['Trial expires', trialDate(dates.expiresAt)]] : []),
    ['First scheduled billing date', trialDate(dates?.firstBillingAt) ?? 'Confirmed after activation'],
    ['Amount after the trial', recurring],
  ]

  return (
    <Card as="section" surface="raised" aria-labelledby="trial-payment-summary">
      <h2 id="trial-payment-summary" className="font-bold text-heading">Enterprise trial summary</h2>
      <dl className="mt-4 grid gap-3 text-sm">
        {details.map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-3">
            <dt>{label}</dt><dd className="font-semibold text-heading">{value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 space-y-2 border-t border-accent/35 pt-4 text-sm">
        <p>A payment method must be verified before the trial starts.</p>
        <p>{terms.trial}</p>
        <p>{terms.renewal}</p>
        <p>{terms.cancellation}</p>
      </div>
    </Card>
  )
}
