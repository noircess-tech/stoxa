import { formatKes, getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'

export default function PricingCard({ plan, annual = false, children }) {
  const { name, monthlyPriceMinor, includedUsers, modules, audience, capacity, moduleCodes } = plan
  const annualPriceMinor = plan.annualPriceMinor ?? getAnnualPriceMinor(monthlyPriceMinor)
  const priceMinor = annual ? annualPriceMinor : monthlyPriceMinor
  const inclusions = [
    ['Included users', capacity?.users ?? includedUsers],
    ['Included modules', moduleCodes?.length ?? modules?.length],
    ...(capacity ? [['Branches', capacity.branches], ['POS registers', capacity.registers],
      ['Warehouses', capacity.warehouses ?? 'With add-on']] : []),
  ]
  const saving = monthlyPriceMinor * 12 - annualPriceMinor

  return (
    <article className="public-glass flex h-full min-w-0 flex-col rounded-card p-5 sm:p-6 lg:p-5">
      <h3 className="text-xl leading-tight font-bold text-heading">{name}</h3>
      <p className={'mt-1.5 text-sm leading-relaxed text-body/90' + (capacity ? ' sm:min-h-10 xl:min-h-0' : '')}>{audience}</p>

      <div className="mt-auto pt-5">
        <p className="text-[clamp(1.45rem,2.35vw,2.1rem)] leading-tight font-[750] tracking-[-.04em] text-heading tabular-nums">
          {formatKes(priceMinor)}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-body/90">per {annual ? 'year' : 'month'} / organisation</p>
        {capacity && annual && saving > 0 && (
          <p className="mt-2 text-xs font-semibold text-heading">Save {formatKes(saving)} per year</p>
        )}

        <dl className="mt-5 divide-y divide-accent/20 border-y border-accent/30 text-sm">
          {inclusions.map(([label, value]) => (
            <div key={label} className="flex items-baseline justify-between gap-2 py-2">
              <dt>{label}</dt>
              <dd className="text-right font-semibold text-heading tabular-nums">{value}</dd>
            </div>
          ))}
        </dl>
      </div>
      {children}
    </article>
  )
}
