import { m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { formatKes, getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import { businessModulePresentation, capacityItems, includedCapacity, tierIcons } from '../../subscriptions/data/planPresentation.js'
import './PricingCard.css'
const highlightedModules = {
  STARTER: ['POINT_OF_SALE', 'INVENTORY', 'SALES', 'PROCUREMENT'],
  GROWTH: ['CRM', 'SRM', 'WAREHOUSE', 'PRODUCT', 'PROCUREMENT'],
  BUSINESS: ['LOGISTICS', 'HUMAN_RESOURCES', 'FINANCE', 'WAREHOUSE', 'SRM'],
  ENTERPRISE: ['PROJECT', 'HUMAN_RESOURCES', 'LOGISTICS', 'FINANCE'],
}

function listHighlights(plan, catalogueModules) {
  return (highlightedModules[plan.code] ?? []).flatMap(code => {
    const [name, Icon] = businessModulePresentation[code]
    if (!plan.moduleCodes) return plan.modules?.includes(name) ? [{ code, name, Icon }] : []
    const module = catalogueModules?.find(item => item.code === code)
    return module && plan.moduleCodes.includes(code) ? [{ ...module, Icon }] : []
  }).slice(0, 4)
}

export default function PricingCard({
  plan, annual = false, highlighted = false, taxMode, catalogueModules, chooseAction, comparisonTo = '#platform-comparison',
  selection, children, trialAvailable = false, reserveTrialStrip = false,
}) {
  const { name, monthlyPriceMinor, audience, capacity } = plan
  const annualPriceMinor = plan.annualPriceMinor ?? getAnnualPriceMinor(monthlyPriceMinor)
  const priceMinor = annual ? annualPriceMinor : monthlyPriceMinor
  const [currency, amount] = formatKes(priceMinor).split(' ')
  const saving = monthlyPriceMinor * 12 - annualPriceMinor
  const TierIcon = tierIcons[plan.code]
  const highlights = listHighlights(plan, catalogueModules)
  const includedModules = selection ? catalogueModules?.filter(module => plan.moduleCodes?.includes(module.code)) ?? [] : []
  const capacities = capacityItems.filter(({ key }) => Number.isSafeInteger(includedCapacity(plan, key)))
  const reducedMotion = useReducedMotion()
  const promotedTrial = trialAvailable && plan.code === 'ENTERPRISE'

  return (
    <m.article
      className={'stoxa-original-theme stoxa-nav-glass pricing-card flex h-full min-w-0 flex-col p-5 text-body ' +
        (reserveTrialStrip ? 'pricing-card--strip-space ' : '') +
        (promotedTrial ? 'pricing-card--trial ' : '') +
        'motion-safe:transition-colors hover:border-accent/70 focus-within:border-accent/70 ' +
        (selection?.selected ? 'border-accent! ring-1 ring-accent/65' : highlighted ? 'border-accent/55!' : '')}
      whileHover={reducedMotion ? undefined : { y: -3 }}
      transition={{ duration: 0.18, ease: 'easeOut' }}
    >
      {promotedTrial && <div className="pricing-card-trial-strip">Free trial available</div>}
      <div className="grid size-12 place-items-center rounded-control border border-accent/30 bg-surface/55 text-accent">
        <TierIcon size={28} strokeWidth={1.5} aria-hidden="true" />
      </div>
      <h3 className="mt-3 text-xl leading-tight font-semibold tracking-tight text-heading">{name}</h3>
      <p className="mt-1 min-h-10 text-sm leading-5">{audience ?? plan.description}</p>

      <div className="mt-4">
        <m.p key={priceMinor} initial={reducedMotion ? false : { opacity: 0.65, y: 2 }} animate={{ opacity: 1, y: 0 }}
          transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
          className="flex items-baseline gap-1.5 whitespace-nowrap leading-none">
          <span className="text-xs font-semibold">{currency}</span>{' '}
          <span className="text-[clamp(1.75rem,3vw,2.25rem)] font-semibold tracking-[-.05em] tabular-nums text-heading">{amount}</span>
        </m.p>
        <p className="mt-1.5 text-xs leading-4">Per {annual ? 'year' : 'month'} / organisation</p>
        {['INCLUSIVE', 'EXCLUSIVE'].includes(taxMode) && <p className="mt-1 text-xs">{taxMode === 'INCLUSIVE' ? 'Tax included' : 'Before tax'}</p>}
        {capacity && annual && (
          <div className="mt-1 min-h-4 text-xs leading-4">
            {saving > 0 && <p>Save {formatKes(saving)} per year</p>}
          </div>
        )}
      </div>

      {(chooseAction || selection || children) && (
        <div className="mt-4 space-y-2">
          {chooseAction && (
            <Button {...chooseAction} className="w-full">Choose {name}</Button>
          )}
          {selection && <label className={`public-action relative w-full ${selection.selected ? 'public-action-primary' : 'public-action-outline'}
            has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-accent
            ${selection.disabled ? 'opacity-60' : 'cursor-pointer'}`}>
            <input type="radio" name="plan" value={plan.code} aria-label={name} checked={selection.selected}
              disabled={selection.disabled} onChange={() => selection.onSelect(plan.code)}
              className="absolute inset-0 m-0 size-full cursor-pointer opacity-0 disabled:cursor-default" />
            {selection.unavailable ? 'Unavailable for checkout' : selection.selected ? 'Selected' : `Choose ${name}`}
          </label>}
          {children}
        </div>
      )}

      <div className="mt-5 border-t border-accent/25 pt-4">
        <h4 className="text-xs font-semibold text-heading">Included capacity</h4>
        <dl className={`mt-3 grid divide-x divide-accent/25 text-center ${capacities.length > 1 ? 'grid-cols-3' : 'w-fit'}`}>
          {capacities.map(({ key, label, Icon }) => {
            const value = includedCapacity(plan, key)
            return (
              <div key={key} className="flex min-w-0 flex-col items-center">
                <dt className="order-last mt-0.5 text-xs">{label}</dt>
                <dd className="grid justify-items-center gap-1.5">
                  <Icon className="text-accent" size={22} strokeWidth={1.5} aria-hidden="true" />
                  <span className="text-lg leading-5 font-semibold tabular-nums text-heading">
                    {value}
                  </span>
                </dd>
              </div>
            )
          })}
        </dl>
      </div>

      {highlights.length > 0 && (
        <div className="mt-5 border-t border-accent/25 pt-4">
          <h4 className="text-xs font-semibold text-heading">Plan highlights</h4>
          <ul className="mt-2.5 space-y-2 text-sm leading-snug">
            {highlights.map(({ code, name, Icon }) => (
              <li key={code} className="flex items-start gap-2">
                <Icon size={18} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
                <span>{name}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-auto pt-3">
        {selection ? includedModules.length > 0 && <details className="text-xs">
          <summary className="flex min-h-11 cursor-pointer items-center rounded-sm font-semibold text-body hover:text-heading">
            Included modules ({includedModules.length})
          </summary>
          <ul className="space-y-1 pb-2 text-sm">{includedModules.map(module => <li key={module.code}>{module.name}</li>)}</ul>
        </details> : <Link to={comparisonTo} preventScrollReset
          className="inline-flex min-h-11 items-center gap-1 rounded-sm text-xs font-semibold text-body hover:text-heading hover:underline
            focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-body">
          Explore plan capabilities
          <span className="sr-only"> for {name}</span>
        </Link>}
      </div>
    </m.article>
  )
}
