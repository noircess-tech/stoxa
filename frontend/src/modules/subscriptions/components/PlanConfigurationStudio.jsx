import { domMax, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { Check } from 'lucide-react'
import { useId, useState } from 'react'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import { tierIcons } from '../data/planPresentation.js'
import { priceFor } from '../data/subscriptionConfiguration.js'
import {
  buildSubscriptionSummary,
  resetCapacityToIncluded,
  switchPlanPreservingCapacity,
  updateTotalCapacity,
} from '../services/subscriptionPricingService.js'
import CapacityControlRow from './CapacityControlRow.jsx'
import SegmentedBillingSelector from './SegmentedBillingSelector.jsx'
import SubscriptionSummaryPanel from './SubscriptionSummaryPanel.jsx'

export default function PlanConfigurationStudio({
  id = 'build-subscription',
  catalogue,
  configuration,
  onChange,
  primaryAction,
  heading = 'Configure your plan',
  description = 'Select a subscription, choose how you bill and adjust capacity for your team and locations.',
  headingAs = 'h2',
  trial = false,
  disabled = false,
  lockPlanAndCycle = false,
  showWarehouses = false,
  moduleControls,
  quote = null,
  summaryExtra = null,
  summaryFooterNote = null,
  className = '',
}) {
  const studioId = useId()
  const reduceMotion = useReducedMotion()
  const [statusMessage, setStatusMessage] = useState('')
  const summary = buildSubscriptionSummary(catalogue, configuration, { trial, includeWarehouses: showWarehouses })
  const { plan: selectedPlan, cycleMeta, capacities, hasCustomCapacity } = summary
  const plans = lockPlanAndCycle ? [selectedPlan] : catalogue.plans
  const controlledCapacities = capacities.filter(item => catalogue.capacityAddons.some(addon => addon.key === item.key))
  const hasCapacityControls = controlledCapacities.length > 0
  const HeadingTag = headingAs

  function handleSelectPlan(planCode) {
    if (lockPlanAndCycle || disabled || planCode === configuration.planCode) return
    setStatusMessage('')
    onChange(switchPlanPreservingCapacity(catalogue, configuration, planCode))
  }

  function handleCycleChange(billingCycle) {
    if (lockPlanAndCycle || disabled || billingCycle === configuration.billingCycle) return
    setStatusMessage('')
    onChange({ ...configuration, billingCycle })
  }

  function handleCapacityTotal(key, nextTotal) {
    const current = capacities.find(item => item.key === key)
    if (disabled || !current || (trial && nextTotal > current.total)) return
    setStatusMessage('')
    onChange(updateTotalCapacity(catalogue, configuration, key, nextTotal))
  }

  function handleReset() {
    if (disabled || !hasCustomCapacity) return
    const next = resetCapacityToIncluded(catalogue, configuration)
    onChange({ ...next, moduleAddons: configuration.moduleAddons })
    setStatusMessage(`Restored included capacity for ${selectedPlan.name}.`)
  }

  return (
    <section
      id={id}
      tabIndex={-1}
      aria-labelledby={heading ? `${studioId}-heading` : undefined}
      className={`scroll-mt-8 focus:outline-none ${className}`}
    >
      {heading && (
        <div className="mb-5 max-w-2xl">
          <HeadingTag
            id={`${studioId}-heading`}
            className="section-heading focus:outline-none"
            tabIndex={headingAs === 'h1' ? -1 : undefined}
          >
            {heading}
          </HeadingTag>
          {description && (
            <p className="mt-2.5 text-sm leading-relaxed text-body sm:text-base">
              {description}
            </p>
          )}
        </div>
      )}

      <LazyMotion features={domMax}>
        <div className="stoxa-original-theme stoxa-nav-glass p-4 sm:p-6 lg:p-7">
          <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-8">
            <div className="min-w-0 space-y-6">
              <fieldset disabled={disabled || lockPlanAndCycle} className="min-w-0">
                <legend className="mb-3 text-sm font-semibold text-heading">{lockPlanAndCycle ? 'Selected subscription' : 'Subscription'}</legend>
                <div className={lockPlanAndCycle ? 'grid max-w-xs' : 'grid grid-cols-2 gap-2.5 sm:grid-cols-4'}>
                  {plans.map(plan => {
                    const selected = plan.code === configuration.planCode
                    const TierIcon = tierIcons[plan.code]
                    const planPrice = priceFor(plan, configuration.billingCycle)
                    return (
                      <label
                        key={plan.code}
                        className={`relative flex min-w-0 flex-col justify-between gap-2.5 rounded-control border p-3.5
                          transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent
                          ${lockPlanAndCycle || disabled ? 'cursor-default opacity-80' : 'cursor-pointer'}
                          ${selected
                            ? 'border-accent/80 bg-accent/16 shadow-[0_0_24px_-10px_rgba(139,124,199,0.55)]'
                            : 'border-accent/20 bg-surface/50 hover:border-accent/45 hover:bg-panel/40'
                          }`}
                      >
                        <input
                          type="radio"
                          name={`studio-plan-${studioId}`}
                          value={plan.code}
                          checked={selected}
                          disabled={lockPlanAndCycle || disabled}
                          onChange={() => handleSelectPlan(plan.code)}
                          className="sr-only"
                        />
                        {selected && (
                          <m.span
                            layoutId={reduceMotion ? undefined : `selected-plan-border-${studioId}`}
                            transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 rounded-control ring-1 ring-accent/40"
                          />
                        )}
                        <div className="flex items-center justify-between gap-2">
                          <span className={`grid size-8 place-items-center rounded-lg border ${selected ? 'border-accent/40 bg-accent/20 text-accent' : 'border-accent/20 bg-surface/70 text-body'}`}>
                            {TierIcon && <TierIcon size={17} strokeWidth={1.5} aria-hidden="true" />}
                          </span>
                          <span
                            aria-hidden="true"
                            className={`grid size-4.5 place-items-center rounded-full border transition-colors ${
                              selected ? 'border-accent bg-accent text-on-accent' : 'border-body/40 bg-transparent'
                            }`}
                          >
                            {selected && <Check size={11} strokeWidth={2.25} />}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <span className="block truncate text-sm font-semibold text-heading">{plan.name}</span>
                          <span className="mt-0.5 block text-xs text-body tabular-nums">
                            {formatKes(planPrice)}
                            <span className="text-body/75"> / {cycleMeta.shortPeriod}</span>
                          </span>
                        </div>
                      </label>
                    )
                  })}
                </div>
              </fieldset>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-accent/15 pt-5">
                <div>
                  <p className="text-sm font-semibold text-heading">Billing cycle</p>
                  <p className="mt-0.5 text-xs text-body/85">
                    {selectedPlan.annualDiscountBps > 0 &&
                      `Annual billing saves ${selectedPlan.annualDiscountBps / 100}% on the base subscription.`}
                  </p>
                </div>
                <SegmentedBillingSelector
                  value={configuration.billingCycle}
                  onChange={handleCycleChange}
                  annualDiscount={selectedPlan.annualDiscountBps / 100}
                  disabled={disabled || lockPlanAndCycle}
                  label="Studio billing cycle"
                />
              </div>

              {moduleControls}

              {hasCapacityControls && <fieldset disabled={disabled} className="min-w-0 border-t border-accent/15 pt-3">
                <legend className="pr-2 text-sm font-semibold text-heading">Capacity</legend>
                <p className="mb-3 text-xs text-body/85">
                  {trial
                    ? 'Additional capacity during a trial requires billing approval.'
                    : 'Included allocations are fixed minimums. Expand only what you need.'}
                </p>

                <div className="divide-y divide-accent/18 rounded-card border border-accent/20 bg-surface/45 px-4 py-2 sm:px-5">
                  {controlledCapacities.map(item => (
                    <CapacityControlRow
                      key={item.key}
                      item={trial ? { ...item, max: item.total, sliderMax: item.total } : item}
                      cycleMeta={cycleMeta}
                      disabled={disabled || (trial && item.additional === 0)}
                      onChangeTotal={handleCapacityTotal}
                    />
                  ))}
                </div>
              </fieldset>}

              <div className="sr-only" role="status" aria-live="polite">
                {statusMessage}
              </div>

              {primaryAction && (
                <div className="sticky bottom-3 z-10 flex items-center justify-between gap-3 rounded-control border border-accent/45 bg-panel/95 px-4 py-3 backdrop-blur-md lg:hidden">
                  <div className="min-w-0">
                    <p className="text-[0.7rem] font-medium text-body">Subscription total</p>
                    <p className="truncate text-base font-bold text-heading tabular-nums">
                      {formatKes(summary.trial?.payableTodayMinor ?? summary.totalMinor)}
                      <span className="text-xs font-normal text-body">
                        {summary.trial ? ' today' : ` / ${cycleMeta.period}`}
                      </span>
                    </p>
                  </div>
                  <Button
                    to={primaryAction.to}
                    href={primaryAction.href}
                    onClick={primaryAction.onClick}
                    disabled={primaryAction.disabled}
                    className="shrink-0 px-4!"
                  >
                    {primaryAction.label}
                  </Button>
                </div>
              )}
            </div>

            <div id="your-subscription-summary" tabIndex={-1} className="scroll-mt-8 focus:outline-none lg:sticky lg:top-6">
              <SubscriptionSummaryPanel
                summary={summary}
                quote={quote}
                primaryAction={primaryAction}
                onReset={hasCapacityControls ? handleReset : undefined}
                resetLabel={lockPlanAndCycle ? 'Reset capacity' : undefined}
                resetDisabled={disabled || !hasCustomCapacity}
                extraContent={summaryExtra}
                footerNote={summaryFooterNote}
              />
            </div>
          </div>
        </div>
      </LazyMotion>
    </section>
  )
}
