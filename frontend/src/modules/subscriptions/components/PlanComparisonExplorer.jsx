import { domMax, LayoutGroup, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { Check, Info, RotateCcw } from 'lucide-react'
import { useId, useRef, useState } from 'react'
import { formatKes, getAnnualPriceMinor } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import { planComparisonCategories } from '../data/planComparison.js'
import { tierIcons } from '../data/planPresentation.js'
import { priceFor } from '../data/subscriptionConfiguration.js'

function ComparisonValue({ value, cycle, planName, label, onConfigure }) {
  if (value && typeof value === 'object') {
    const price = formatKes(priceFor(value, cycle))
    return (
      <div className="grid justify-items-center gap-1.5">
        <Button variant="outline" className="px-2! text-xs"
          aria-label={`Configure ${label} for ${planName}, ${price}`} onClick={onConfigure}>{price}</Button>
        <span className="text-xs text-body/85">Add-on</span>
      </div>
    )
  }
  if (value === 'included') {
    return (
      <div className="grid justify-items-center gap-1">
        <Check size={19} strokeWidth={1.7} className="text-accent" aria-hidden="true" />
        <span className="sr-only">Included</span>
      </div>
    )
  }
  if (value == null || value === 'unpublished') {
    return <><span aria-hidden="true" className="text-body/55">—</span><span className="sr-only">
      {value === 'unpublished' ? 'Allocation or entitlement unpublished' : 'Not included'}
    </span></>
  }
  return <span className="font-medium text-heading tabular-nums">{value}</span>
}

function CapabilityLabel({ row }) {
  const { Icon, label, description } = row
  const name = <><Icon size={18} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" /><span>{label}</span></>
  if (!description) return <div className="flex items-center gap-2.5">{name}</div>
  return (
    <details>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-sm py-1 hover:text-body
        focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
        {name}
        <Info size={14} strokeWidth={1.5} className="ml-auto shrink-0 text-accent" aria-hidden="true" />
      </summary>
      <p className="pb-2 pl-6 text-xs leading-relaxed font-normal text-body">{description}</p>
    </details>
  )
}

function Matrix({ category, rows, plans, catalogue, cycle, differences, onConfigure, renderStart, scroll, reducedMotion }) {
  const annual = cycle === 'ANNUAL'
  const transition = { duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }
  const layout = reducedMotion ? false : 'position'
  return (
    <m.div ref={scroll} layoutScroll role="region" tabIndex={0} aria-label="Scrollable comparison matrix"
      className="max-h-[min(36rem,65svh)] overflow-auto overscroll-x-contain rounded-card border border-accent/25
        bg-surface focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
      <table className="w-full table-fixed border-separate border-spacing-0 text-sm"
        style={{ minWidth: `${9.75 + plans.length * 7.5}rem` }}>
        <caption className="sr-only">{category.label} comparison by subscription plan</caption>
        <colgroup><col className="w-[9.75rem] sm:w-[12rem] lg:w-[15rem]" />{plans.map(plan => <col key={plan.code} />)}</colgroup>
        <thead className="sticky top-0 z-20">
          <tr>
            <th scope="col" className="sticky start-0 z-10 border-b border-accent/30 bg-panel px-3 py-4 text-left text-sm text-heading sm:px-5">
              Capability
            </th>
            {plans.map(plan => {
              const Icon = tierIcons[plan.code]
              const price = catalogue ? priceFor(plan, cycle) : annual ? getAnnualPriceMinor(plan.monthlyPriceMinor) : plan.monthlyPriceMinor
              return (
                <th key={plan.code} scope="col" className="border-b border-accent/30 bg-panel p-2 text-center align-top sm:p-3">
                  <m.div layout={layout} transition={transition} className="flex flex-col items-center gap-1.5">
                    <Icon size={22} strokeWidth={1.5} className="text-accent" aria-hidden="true" />
                    <span className="font-semibold text-heading">{plan.name}</span>
                    <span className="text-xs font-semibold text-heading tabular-nums">{formatKes(price)}</span>
                    <span className="text-xs font-normal text-body">Per {annual ? 'year' : 'month'}</span>
                    {renderStart(plan)}
                  </m.div>
                </th>
              )
            })}
          </tr>
        </thead>
        <m.tbody key={category.id + ':' + differences} initial={reducedMotion ? false : { opacity: 0.72 }}
          animate={{ opacity: 1 }} transition={transition}>
          {rows.map(row => (
            <tr key={row.id}>
              <th scope="row" aria-label={row.label} className="sticky start-0 z-10 border-b border-accent/20 bg-surface px-3 py-2.5
                text-left font-medium text-heading sm:px-5">
                <CapabilityLabel row={row} />
              </th>
              {plans.map((plan, index) => {
                const value = row.values[index]
                return (
                  <td key={plan.code} className="h-15 border-b border-accent/20 px-2 py-2.5 text-center">
                    <m.div layout={layout} transition={transition}>
                      <ComparisonValue value={value} label={row.label} planName={plan.name} cycle={cycle}
                        onConfigure={() => onConfigure(plan.code, value)} />
                    </m.div>
                  </td>
                )
              })}
            </tr>
          ))}
        </m.tbody>
      </table>
    </m.div>
  )
}

export default function PlanComparisonExplorer({ plans, catalogue, cycle, onConfigure, renderStart, className = '' }) {
  const id = useId()
  const scroll = useRef(null)
  const filter = useRef(null)
  const reducedMotion = useReducedMotion()
  const [selectedCodes, setSelectedCodes] = useState(() => plans.map(plan => plan.code))
  const [activeId, setActiveId] = useState('capacity')
  const [differences, setDifferences] = useState(false)
  const selected = plans.filter(plan => selectedCodes.includes(plan.code))
  const categories = planComparisonCategories(catalogue, plans)
  const category = categories.find(item => item.id === activeId) ?? categories[0]
  const rows = category.rows.map(row => ({ ...row, values: selected.map(plan => row.valueFor(plan)) }))
    .filter(row => !differences || new Set(row.values.map(value => value?.id ?? value)).size > 1)

  function togglePlan(code) {
    setSelectedCodes(current => {
      if (!current.includes(code)) return [...current, code]
      return current.length > 2 ? current.filter(item => item !== code) : current
    })
  }

  function selectCategory(categoryId) {
    setActiveId(categoryId)
    if (scroll.current) scroll.current.scrollTop = 0
  }

  function moveCategoryFocus(event, index) {
    const last = categories.length - 1
    const destination = {
      ArrowRight: index === last ? 0 : index + 1,
      ArrowLeft: index === 0 ? last : index - 1,
      Home: 0,
      End: last,
    }[event.key]
    if (destination === undefined) return
    event.preventDefault()
    selectCategory(categories[destination].id)
    event.currentTarget.parentElement.children[destination].focus()
  }

  function resetComparison() {
    setSelectedCodes(plans.map(plan => plan.code))
    setActiveId('capacity')
    setDifferences(false)
    scroll.current?.scrollTo({ top: 0, left: 0 })
  }

  return (
    <section id="platform-comparison" tabIndex={-1} aria-labelledby={id + '-title'}
      className={`stoxa-original-theme min-w-0 scroll-mt-8 text-body focus:outline-none ${className}`}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div>
          <h2 id={id + '-title'} className="section-heading">Compare STOXA plans</h2>
          <p className="mt-2 max-w-xl leading-relaxed">Pick the plans you’re considering and see what each one includes.</p>
        </div>
        <Button variant="outline" to="#subscription-plans" preventScrollReset>Back to plans</Button>
      </div>
      <LazyMotion features={domMax}>
        <LayoutGroup id={id}>
          <div className="stoxa-nav-glass min-w-0 overflow-x-clip px-3 py-4 sm:p-6 lg:p-7">
            <fieldset className="min-w-0" aria-describedby={id + '-min'}>
              <legend className="text-base font-semibold text-heading">Select plans to compare</legend>
              <p className="mt-1 text-sm" id={id + '-min'}>Keep at least two plans selected.</p>
              <div className="-mx-1 mt-2 flex gap-2 overflow-x-auto px-1 py-1.5">
                {plans.map(plan => {
                  const Icon = tierIcons[plan.code]
                  const pressed = selectedCodes.includes(plan.code)
                  const locked = pressed && selected.length === 2
                  return (
                    <m.button key={plan.code} type="button" aria-pressed={pressed} aria-disabled={locked}
                      onClick={() => togglePlan(plan.code)} whileTap={reducedMotion || locked ? undefined : { scale: 0.98 }}
                      transition={{ duration: 0.12 }}
                      className="flex min-h-12 min-w-30 shrink-0 cursor-pointer items-center gap-2.5 rounded-control border
                        border-accent/25 bg-surface/70 px-3 text-sm font-semibold text-body
                        motion-safe:transition-colors hover:border-accent/65 focus-visible:outline-2 focus-visible:outline-offset-1
                        focus-visible:outline-accent aria-pressed:border-accent/70 aria-pressed:bg-panel/80 aria-pressed:text-heading
                        aria-disabled:cursor-default sm:min-w-36">
                      <Icon size={20} strokeWidth={1.5} className="shrink-0 text-accent" aria-hidden="true" />
                      {plan.name}
                      <span aria-hidden="true" className={`ml-auto grid size-4 shrink-0 place-items-center rounded-full border
                        ${pressed ? 'border-accent bg-accent text-on-accent' : 'border-body/55'}`}>
                        {pressed && <Check size={12} strokeWidth={2} />}
                      </span>
                    </m.button>
                  )
                })}
              </div>
            </fieldset>

            <m.div layoutScroll role="tablist" aria-label="Comparison categories" className="mt-4 flex gap-1 overflow-x-auto border-b border-accent/25">
              {categories.map(({ id: categoryId, label, Icon }, index) => {
                const active = activeId === categoryId
                return (
                  <button key={categoryId} type="button" role="tab" id={id + '-' + categoryId} aria-controls={id + '-panel'}
                    aria-selected={active} tabIndex={active ? 0 : -1} onClick={() => selectCategory(categoryId)}
                    onKeyDown={event => moveCategoryFocus(event, index)}
                    className="relative flex min-h-17 shrink-0 cursor-pointer flex-col items-center justify-center gap-1.5 whitespace-nowrap
                      px-3.5 pb-2 text-sm font-medium text-body motion-safe:transition-colors hover:text-heading
                      focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-accent aria-selected:text-heading">
                    <Icon size={21} strokeWidth={1.5} className={active ? 'text-accent' : ''} aria-hidden="true" />
                    {label}
                    {active && <m.span aria-hidden="true" layoutId={reducedMotion ? undefined : 'category-indicator'}
                      transition={{ duration: reducedMotion ? 0 : 0.18, ease: 'easeOut' }}
                      className="absolute inset-x-1 bottom-0 h-0.5 rounded-full bg-accent" />}
                  </button>
                )
              })}
            </m.div>

            <div role="tabpanel" id={id + '-panel'} aria-labelledby={id + '-' + activeId}>
              <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 py-2 sm:py-3">
                <h3 className="text-lg font-semibold tracking-tight text-heading sm:text-xl">{category.label}</h3>
                <label className="inline-flex min-h-11 cursor-pointer items-center gap-2.5 rounded-control px-1 text-sm font-medium">
                  <input ref={filter} type="checkbox" checked={differences} onChange={event => setDifferences(event.target.checked)}
                    className="peer sr-only" />
                  <span aria-hidden="true" className="relative h-5 w-9 rounded-full border border-accent/65 bg-surface
                    motion-safe:transition-colors before:absolute before:start-0.5 before:top-0.5 before:size-3.5 before:rounded-full
                    before:bg-body motion-safe:before:transition-transform peer-checked:bg-accent
                    peer-checked:before:translate-x-4 peer-checked:before:bg-on-accent
                    peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent" />
                  Differences only
                </label>
              </div>
              {category.id === 'modules' && <p className="mb-3 text-xs">Module access follows STOXA’s release schedule.</p>}

              {rows.length ? (
                <Matrix category={category} rows={rows} plans={selected} catalogue={catalogue} cycle={cycle} differences={differences}
                  onConfigure={onConfigure} renderStart={renderStart} scroll={scroll} reducedMotion={reducedMotion} />
              ) : (
                <div className="rounded-card border border-accent/25 bg-surface px-4 py-8 text-center">
                  <p role="status" className="font-semibold text-heading">No differences in {category.label.toLowerCase()}</p>
                  <p className="mt-1 text-sm">The selected plans have the same entries in this category.</p>
                  <Button variant="ghost" className="mt-2" onClick={() => {
                    setDifferences(false)
                    filter.current?.focus({ preventScroll: true })
                  }}>Show all capabilities</Button>
                </div>
              )}
            </div>

            <footer className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
              <p className="text-sm tabular-nums" role="status">{selected.length} of {plans.length} plans selected</p>
              <Button variant="ghost" className="px-2!" onClick={resetComparison}>
                <RotateCcw size={17} strokeWidth={1.5} aria-hidden="true" />
                Reset comparison
              </Button>
            </footer>
          </div>
        </LayoutGroup>
      </LazyMotion>
    </section>
  )
}
