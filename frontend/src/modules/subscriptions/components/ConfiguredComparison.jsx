import { Fragment, useId, useState } from 'react'
import { m, useReducedMotion } from 'framer-motion'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import { eligibleAddons, priceFor } from '../data/subscriptionConfiguration.js'
import { comparisonGroups } from '../data/pricingContent.js'
import { ComparisonMatrix, ComparisonRows, ComparisonValue } from './PlanComparisonTable.jsx'

function comparisonRows(group, catalogue) {
  const capacity = group.capacity ? [
    ['Users', plan => plan.capacity.users], ['Branches', plan => plan.capacity.branches],
    ['Warehouses', plan => plan.capacity.warehouses ?? 'conditional'],
    ['POS registers', plan => plan.capacity.registers],
    ['Business modules', plan => plan.moduleCodes.length], ['Capacity expansion', () => 'included'],
  ] : []
  const modules = (group.modules ?? []).map(code => {
    const module = catalogue.modules.find(item => item.code === code)
    const addon = catalogue.moduleAddons.find(item => item.code === code)
    return [module.name, plan => plan.moduleCodes.includes(code) ? (module.released ? 'included' : 'forthcomingIncluded') : addon]
  })
  const expansion = group.expansion ? [
    ['Available module add-ons', plan => eligibleAddons(catalogue, plan.code).length],
    ...catalogue.capacityAddons.map(item => [item.name, plan => item.requiresModule &&
      !plan.moduleCodes.includes(item.requiresModule) ? 'conditional' : item]),
  ] : []
  return [...capacity, ...modules, ...(group.included ?? []).map(name => [name, () => 'included']),
    ...(group.forthcoming ?? []).map(name => [name, () => 'forthcoming']), ...expansion]
}

function Cell({ value, cycle, plan, onConfigure }) {
  if (value && typeof value === 'object') {
    const price = formatKes(priceFor(value, cycle))
    return (
      <button type="button" onClick={() => onConfigure(plan.code, value)} title={value.description}
        className="inline-flex min-h-10 max-w-full cursor-pointer items-center justify-center gap-1 rounded-lg border border-accent/35 bg-panel/65 px-1.5 text-xs leading-tight font-semibold text-heading hover:border-accent hover:bg-panel sm:px-2.5"
        aria-label={'Configure ' + value.name + ' for ' + plan.name + ', ' + price}>
        <WorkspaceIcon name="plus" className="size-3 shrink-0 text-body" />{price}
      </button>
    )
  }
  if (value === 'forthcomingIncluded') return (
    <div className="grid justify-items-center gap-0.5">
      <ComparisonValue value="included" />
      <span className="text-[.6875rem]">Forthcoming</span>
    </div>
  )
  if (value === 'forthcoming') return <span className="text-xs text-body">Forthcoming</span>
  if (value === 'conditional') return (
    <span className="text-xs leading-snug" title="Requires Warehouse Module access">Requires Warehouse</span>
  )
  return <ComparisonValue value={value} />
}

const disclosureAction = 'min-h-10 cursor-pointer rounded-lg px-2.5 text-xs font-semibold text-body hover:bg-panel hover:text-heading disabled:cursor-default disabled:opacity-50 disabled:hover:bg-transparent'

export default function ConfiguredComparison({ catalogue, cycle, onConfigure, renderBilling, renderStart }) {
  const detailsId = useId()
  const reduceMotion = useReducedMotion()
  const [open, setOpen] = useState([comparisonGroups[0].title])
  const [different, setDifferent] = useState(false)
  const groups = comparisonGroups.map(group => ({ ...group, rows: comparisonRows(group, catalogue) }))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-card border border-accent/30 bg-surface/80 px-3 py-2.5 sm:px-4">
        {renderBilling()}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex min-h-10 cursor-pointer items-center gap-2 rounded-lg border border-accent/35 px-2.5 text-sm font-semibold text-heading has-checked:border-accent has-checked:bg-panel/75">
            <input className="size-4 accent-accent" type="checkbox" checked={different}
              onChange={event => setDifferent(event.target.checked)} />
            Differences only
          </label>
          <div className="flex items-center rounded-lg bg-panel/30" role="group" aria-label="Comparison categories">
            <button type="button" className={disclosureAction} disabled={open.length === groups.length}
              onClick={() => setOpen(groups.map(group => group.title))}>Expand all</button>
            <button type="button" className={disclosureAction} disabled={!open.length}
              onClick={() => setOpen([])}>Collapse all</button>
          </div>
        </div>
      </div>

      <ComparisonMatrix plans={catalogue.plans} annual={cycle === 'ANNUAL'} priceForPlan={plan => priceFor(plan, cycle)}
        renderStart={plan => renderStart(plan, true)}>
        {visiblePlans => groups.map((group, index) => {
          const rows = different ? group.rows.filter(([, rule]) =>
            new Set(visiblePlans.map(plan => rule(plan))).size > 1) : group.rows
          if (!rows.length) return null

          const expanded = open.includes(group.title)
          const id = detailsId + '-' + index
          const columns = visiblePlans.length + 1
          return (
            <Fragment key={group.title}>
              <tbody>
                <tr><td className="border-b border-accent/20 p-0" colSpan={columns}>
                  <button type="button" className="flex min-h-14 w-full cursor-pointer items-center gap-3 bg-panel/45 px-3 text-left text-sm font-bold text-heading hover:bg-panel/75 aria-expanded:bg-panel/80 sm:px-5 sm:text-base"
                    aria-controls={id} aria-expanded={expanded} onClick={() => setOpen(current =>
                      current.includes(group.title) ? current.filter(title => title !== group.title) : [...current, group.title])}>
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-accent/25 bg-surface/80 text-body">
                      <WorkspaceIcon name={group.icon} className="size-4" />
                    </span>
                    {group.title}
                    <m.span animate={{ rotate: expanded ? 180 : 0 }} transition={{ duration: reduceMotion ? 0 : .16 }}
                      className="ml-auto grid size-7 shrink-0 place-items-center rounded-md text-body">
                      <WorkspaceIcon name="chevron" className="size-4" />
                    </m.span>
                  </button>
                </td></tr>
              </tbody>
              <tbody id={id} hidden={!expanded}>
                {expanded && <ComparisonRows rows={rows} plans={visiblePlans}
                  renderCell={(value, plan) => <Cell value={value} cycle={cycle} plan={plan} onConfigure={onConfigure} />} />}
              </tbody>
            </Fragment>
          )
        })}
      </ComparisonMatrix>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2 px-1 text-xs text-body" aria-label="Comparison key">
        <ComparisonValue value="included" />
        <span className="inline-flex items-center gap-1.5"><WorkspaceIcon name="plus" className="size-3.5" />Paid add-on</span>
        <span>— Unavailable</span>
      </div>
    </div>
  )
}
