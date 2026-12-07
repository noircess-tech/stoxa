import Card from '../../../components/ui/Card.jsx'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import { paymentMethodLabels, paymentMethods, validAmount } from '../services/paymentApi.js'
import { minorAmount, validDate } from '../../subscriptions/services/subscriptionLifecycle.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })

function trialDate(value) {
  return validDate(value) ? dateFormat.format(new Date(value)) : null
}

export default function TrialPaymentSummary({ plan, billingCycle, offer, quote, configurationQuote, taxMode, verificationAvailable, method }) {
  const dates = quote?.trial
  const terms = dates?.offer.terms ?? offer.terms
  const recurring = dates ? formatKes(dates.recurringAmountMinor) : 'Awaiting confirmed pricing'
  const verification = verificationAvailable && validAmount(dates?.verification?.amountMinor) ? dates.verification.amountMinor : null
  const breakdown = quote ? configurationQuote?.breakdown : null
  const tax = ['INCLUSIVE', 'EXCLUSIVE'].includes(taxMode) && minorAmount(breakdown?.taxMinor)
    ? ['VAT on renewal', formatKes(breakdown.taxMinor)] : null
  const details = [
    ['Plan', plan.name],
    ['Billing cycle', billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'],
    ['Trial duration', `${offer.durationMonths} calendar ${offer.durationMonths === 1 ? 'month' : 'months'}`],
    ['Trial subscription price', formatKes(offer.subscriptionAmountMinor)],
    // The verification charge is real money, so it is listed rather than hidden
    // behind "KES 0.00". The summary must state what the customer pays.
    ['Verification charge today', verification ? formatKes(verification) : 'Awaiting confirmed pricing'],
    ...(method ? [['Payment method', paymentMethodLabels[method]]] : []),
    ...(trialDate(dates?.startAt) ? [['Trial starts', trialDate(dates.startAt)]] : []),
    ...(trialDate(dates?.expiresAt) ? [['Trial expires', trialDate(dates.expiresAt)]] : []),
    ['Renewal due', trialDate(dates?.firstBillingAt) ?? 'Confirmed after activation'],
    ...(tax ? [tax] : []),
    ['Amount after the trial', recurring],
    ['Total payable today', verification ? formatKes(verification) + (verification % 100 === 0 ? '.00' : '') : 'Awaiting confirmed pricing'],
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
        <p>The trial starts after the verification charge is confirmed. The verification charge will be refunded separately after confirmation; contact support if you need an update.</p>
        {method === paymentMethods.card && <p>Automatic renewal is possible only if the card provides a reusable authorisation and automatic collection is enabled. Otherwise, a new payment is required.</p>}
        {method && method !== paymentMethods.card && <p>This method cannot be charged automatically at renewal. You will need to make a new payment when the trial ends.</p>}
        <p>{terms.renewal}</p>
        <p>{terms.cancellation}</p>
      </div>
    </Card>
  )
}
