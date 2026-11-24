import { formatKes, getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'

export default function PricingCard({ plan, annual = false, children }) {
  const { name, monthlyPriceMinor, includedUsers, modules, audience } = plan
  const priceMinor = annual ? getAnnualPriceMinor(monthlyPriceMinor) : monthlyPriceMinor

  return (
    <article className="public-glass flex h-full min-w-0 flex-col rounded-card p-5 sm:p-6 lg:p-5">
      <h3 className="text-xl leading-tight font-bold text-heading">{name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-body/90">{audience}</p>

      <div className="mt-auto pt-6">
        <p className="text-[clamp(1.5rem,2.5vw,2rem)] leading-tight font-[750] tracking-tight
          text-heading tabular-nums">
          {formatKes(priceMinor)}
        </p>
        <p className="mt-1 text-sm text-body/90">per {annual ? 'year' : 'month'} / organisation</p>

        <dl className="mt-5 divide-y divide-accent/25 border-t border-accent/35
          text-sm text-body/90">
          <div className="flex items-center justify-between gap-3 py-2.5">
            <dt>Included users</dt>
            <dd className="font-bold text-body tabular-nums">{includedUsers}</dd>
          </div>
          <div className="flex items-center justify-between gap-3 pt-2.5">
            <dt>Included modules</dt>
            <dd className="font-bold text-body tabular-nums">{modules.length}</dd>
          </div>
        </dl>
      </div>
      {children}
    </article>
  )
}
