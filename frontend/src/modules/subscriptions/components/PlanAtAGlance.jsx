import { Layers3, Wallet } from 'lucide-react'
import { useId } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { capacityItems, includedCapacity, tierIcons } from '../data/planPresentation.js'
import { billingCycles, getSubscriptionPrice } from '../utils/pricingFormatter.js'

export default function PlanAtAGlance({ plan, cycle }) {
  const headingId = useId()
  const annual = cycle === billingCycles.annual
  const entries = plan ? [
    { label: 'Selected plan', value: plan.name, Icon: tierIcons[plan.code] },
    {
      label: annual ? 'Annual base price' : 'Monthly base price',
      value: formatKes(annual
        ? plan.annualPriceMinor ?? getSubscriptionPrice(plan.monthlyPriceMinor, cycle, plan.annualDiscountBps).totalMinor
        : plan.monthlyPriceMinor),
      Icon: Wallet,
    },
    { label: 'Included modules', value: plan.moduleCodes?.length ?? plan.modules.length, Icon: Layers3 },
    ...capacityItems.flatMap(({ key, label, Icon }) => {
      const value = includedCapacity(plan, key)
      return Number.isSafeInteger(value) ? [{ label, value, Icon }] : []
    }),
  ] : []

  return (
    <section className="stoxa-original-theme stoxa-nav-glass mt-5 p-4 sm:p-5" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-base font-semibold text-heading">At a glance</h2>
      {plan ? (
        <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-x-4 gap-y-3 border-t border-accent/20 pt-4">
          {entries.map(({ label, value, Icon }) => (
            <div key={label} className="relative min-w-0 py-1 pl-10">
              <Icon size={18} strokeWidth={1.5} aria-hidden="true"
                className="absolute top-2 left-1 text-accent" />
              <dt className="text-xs font-medium text-body">{label}</dt>
              <dd className="mt-0.5 text-base font-semibold wrap-anywhere text-heading tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      ) : <p className="mt-2 text-sm text-body">Choose a plan to see its price, modules and included capacity.</p>}
    </section>
  )
}
