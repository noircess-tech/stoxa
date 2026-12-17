import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Card from '../../../components/ui/Card.jsx'

export function CapacitySummary({ calculation }) {
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2 rounded-control border border-accent/25 bg-surface/75 p-3 text-xs sm:text-sm">
      {[['Modules', calculation.moduleCodes.length], ...calculation.capacityLines
        .filter(line => line.final != null).map(line => [line.label, line.final])]
        .map(([label, value]) => (
          <div key={label} className="flex flex-wrap items-baseline justify-between gap-x-2">
            <dt>{label}</dt>
            <dd className="font-semibold tabular-nums text-heading">{value}</dd>
          </div>
        ))}
    </dl>
  )
}

export default function ConfigurationTotals({ catalogue, calculation, quote, children }) {
  const reducedMotion = useReducedMotion()
  if (!calculation.capacityLines) return null
  const period = calculation.billingCycle === 'ANNUAL' ? 'year' : 'month'
  const lines = [
    ['Base subscription', formatKes(calculation.baseMinor)],
    ...(calculation.moduleMinor > 0 ? [['Module add-ons', formatKes(calculation.moduleMinor)]] : []),
    ...(calculation.capacityMinor > 0 ? [['Capacity add-ons', formatKes(calculation.capacityMinor)]] : []),
    ...(calculation.savingsMinor ? [['Annual savings included', formatKes(calculation.savingsMinor)]] : []),
    ...(catalogue.tax?.mode === 'DISABLED' ? [] : [[
      'Taxes', calculation.taxMinor === null ? 'Confirmed before payment' :
        formatKes(calculation.taxMinor) + (catalogue.tax?.mode === 'INCLUSIVE' ? ' included' : ''),
    ]]),
  ]
  return (
    <Card as="section" aria-label={quote ? 'Billing summary' : 'Subscription estimate'} className="space-y-5">
      <div>
        <h2 className="text-xl font-bold text-heading">{quote ? 'Billing summary' : 'Subscription estimate'}</h2>
        <p className="mt-1 text-sm">{catalogue.plans.find(plan => plan.code === calculation.planCode)?.name} · Per {period}</p>
      </div>
      <CapacitySummary calculation={calculation} />
      <dl className="grid gap-2 text-sm">
        {lines.map(([label, value]) => <div key={label} className="flex justify-between gap-3">
          <dt>{label}</dt><dd className="text-right font-semibold tabular-nums text-heading">{value}</dd>
        </div>)}
      </dl>
      <div className="border-t border-accent/30 pt-4">
        <p className="text-sm">{quote ? 'Amount payable today' : 'Estimated recurring total'}</p>
        <LazyMotion features={domAnimation}>
          <m.p key={quote?.amountDueMinor ?? calculation.totalMinor} aria-live="polite"
            initial={reducedMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
            className="mt-1 text-3xl font-bold tabular-nums tracking-tight text-heading">
            {formatKes(quote?.amountDueMinor ?? calculation.totalMinor)}
          </m.p>
        </LazyMotion>
        {quote && <p className="mt-2 text-sm">Future recurring amount {formatKes(calculation.totalMinor)} per {period}.</p>}
        {quote?.nextBillingAt && Number.isFinite(Date.parse(quote.nextBillingAt)) &&
          <p className="mt-1 text-sm">Next billing date {new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' }).format(new Date(quote.nextBillingAt))}.</p>}
      </div>
      {children}
    </Card>
  )
}
