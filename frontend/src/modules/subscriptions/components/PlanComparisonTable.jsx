import { useState, useSyncExternalStore } from 'react'
import { formatKes, getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'

const wideComparison = '(min-width: 48rem)'

function subscribeToWidth(onChange) {
  const media = window.matchMedia(wideComparison)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

const isWideComparison = () => window.matchMedia(wideComparison).matches

export const comparisonPlanLink = 'inline-flex min-h-10 max-w-full items-center justify-center gap-1.5 rounded-lg border border-accent/50 bg-surface/70 px-2 text-xs font-semibold text-heading motion-safe:transition-colors hover:border-accent hover:bg-raised sm:px-3'

export function ComparisonMatrix({ plans, annual, priceForPlan, renderStart, children }) {
  const wide = useSyncExternalStore(subscribeToWidth, isWideComparison)
  const [pair, setPair] = useState(() => plans.slice(0, 2).map(plan => plan.code))
  const visiblePlans = wide ? plans : pair.map(code => plans.find(plan => plan.code === code)).filter(Boolean)

  function selectPlan(index, code) {
    setPair(current => current[1 - index] === code ? [current[1], current[0]] :
      current.map((entry, position) => position === index ? code : entry))
  }

  return (
    <div className="rounded-card border border-accent/40 bg-surface shadow-[0_16px_42px_-30px_var(--color-canvas)]">
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm">
        <caption className="sr-only">STOXA subscription plan comparison</caption>
        <colgroup>
          <col className="w-[35%] md:w-[26%]" />
          {visiblePlans.map(plan => <col key={plan.code} />)}
        </colgroup>
        <thead className="sticky top-0 z-10 bg-panel text-heading">
          <tr>
            <th scope="col" className="rounded-tl-card border-b border-accent/40 px-3 py-3 text-left align-bottom sm:px-5 sm:py-4">
              <span className="block text-xs font-semibold text-body sm:text-sm">Features</span>
            </th>
            {visiblePlans.map((plan, index) => (
              <th key={wide ? plan.code : index} scope="col" className="border-b border-l border-accent/40 p-2 text-center align-top last:rounded-tr-card sm:p-3">
                <div className="flex h-full flex-col items-center gap-1.5">
                  {wide ? <span className="font-bold text-heading sm:text-base">{plan.name}</span> : (
                    <label className="relative block w-full">
                      <span className="sr-only">Compare plan {index + 1}</span>
                      <select className="min-h-10 w-full cursor-pointer appearance-none rounded-lg border border-accent/40 bg-surface px-1.5 pr-5 text-xs font-bold text-heading"
                        value={plan.code} onChange={event => selectPlan(index, event.target.value)}>
                        {plans.map(option => <option key={option.code} value={option.code}>{option.name}</option>)}
                      </select>
                      <WorkspaceIcon name="chevron" className="pointer-events-none absolute top-1/2 right-1 size-3 -translate-y-1/2 text-body" />
                    </label>
                  )}
                  <div>
                    <span className="block text-xs font-bold tracking-tight text-heading tabular-nums lg:text-[.98rem]">
                      {formatKes(priceForPlan(plan))}
                    </span>
                    <span className="block text-[.6875rem] font-normal text-body sm:text-xs">per {annual ? 'year' : 'month'}</span>
                  </div>
                  {renderStart(plan)}
                </div>
              </th>
            ))}
          </tr>
        </thead>
        {children(visiblePlans)}
      </table>
    </div>
  )
}

export function ComparisonRows({ rows, plans, renderCell }) {
  return rows.map(([label, valueForPlan]) => (
    <tr key={label} className="group even:bg-panel/25 hover:bg-panel/45">
      <th scope="row" className="break-words border-b border-accent/15 px-3 py-3 text-left text-xs leading-snug font-semibold text-heading sm:px-5 sm:text-sm">
        {label}
      </th>
      {plans.map(plan => (
        <td key={plan.code} className="border-b border-l border-accent/15 px-1.5 py-2.5 text-center sm:px-3">
          {renderCell(valueForPlan(plan), plan)}
        </td>
      ))}
    </tr>
  ))
}

export function ComparisonValue({ value }) {
  if (value === 'included') return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-heading">
      <WorkspaceIcon name="check" className="size-4 text-body" />Included
    </span>
  )
  if (value == null) return <><span aria-hidden="true">—</span><span className="sr-only">Unavailable</span></>
  return <span className={'text-xs tabular-nums sm:text-sm' + (typeof value === 'number' ? ' font-bold text-heading' : '')}>{value}</span>
}

const enterpriseOptions = [
  ['White-label options', 'included'],
  ['Advanced customisation', 'included'],
  ['Custom integrations', 'Optional'],
]

export default function PlanComparisonTable({ plans, moduleNames, annual, renderStart }) {
  const features = [
    ['Included users', plan => plan.includedUsers],
    ['Included modules', plan => plan.modules.length],
    ['Web and mobile access', () => 'included'],
    ['Support', plan => plan.support],
    ...enterpriseOptions.map(([label, availability]) => [label, plan => plan.code === 'ENTERPRISE' ? availability : null]),
  ]
  const moduleRows = moduleNames.map(name => [name, plan => plan.modules.includes(name) ? 'included' : null])

  return (
    <ComparisonMatrix plans={plans} annual={annual} renderStart={renderStart}
      priceForPlan={plan => annual ? getAnnualPriceMinor(plan.monthlyPriceMinor) : plan.monthlyPriceMinor}>
      {visiblePlans => <tbody>
        <ComparisonRows rows={[...features, ...moduleRows]} plans={visiblePlans} renderCell={value => <ComparisonValue value={value} />} />
      </tbody>}
    </ComparisonMatrix>
  )
}
