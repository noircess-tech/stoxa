import { domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import Button from '../../../components/ui/Button.jsx'
import { contactFaqPath, publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import PlanComparisonExplorer from '../../subscriptions/components/PlanComparisonExplorer.jsx'
import PlanConfigurationStudio from '../../subscriptions/components/PlanConfigurationStudio.jsx'
import { calculateConfiguration, emptyConfiguration, reconcileConfiguration } from '../../subscriptions/data/subscriptionConfiguration.js'
import { enterprise, foundation } from '../../subscriptions/data/pricingContent.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import { trialVerificationAmountMinor } from '../../subscriptions/services/subscriptionLifecycle.js'
import { canPurchasePlan, commonAnnualDiscount, switchPlanPreservingCapacity } from '../../subscriptions/services/subscriptionPricingService.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import BillingToggle from '../components/BillingToggle.jsx'
import PricingCard from '../components/PricingCard.jsx'
import PricingJumpLink from '../components/PricingJumpLink.jsx'

const pricingNavigation = [
  ['Plans', '#subscription-plans'],
  ['Compare', '#platform-comparison'],
  ['Configure', '#build-subscription'],
  ['View FAQs', contactFaqPath],
]

function Section({ id, title, description, action, children, className = '' }) {
  return (
    <section id={id} aria-labelledby={id + '-heading'} tabIndex={-1} className={'scroll-mt-8 focus:outline-none ' + className}>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h2 id={id + '-heading'} className="text-2xl font-bold tracking-[-.035em] text-heading sm:text-3xl">{title}</h2>
          {description && <p className="mt-2 text-sm leading-relaxed text-body sm:text-base">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  )
}

export default function ConfiguredPricingPage({ catalogue, preferredPlanCode }) {
  const { active, draft, billingCycle, saveDraft, sample } = useSubscriptionConfiguration()
  const { hash } = useLocation()
  const reduceMotion = useReducedMotion()

  const [configuration, setConfiguration] = useState(() => {
    const base = draft ?? emptyConfiguration(preferredPlanCode ?? catalogue.plans[0].code, billingCycle)
    return preferredPlanCode && base.planCode !== preferredPlanCode
      ? switchPlanPreservingCapacity(catalogue, base, preferredPlanCode)
      : reconcileConfiguration(catalogue, base)
  })

  const cycle = configuration.billingCycle
  const annual = cycle === billingCycles.annual
  const trialAvailable = catalogue.trialOffer?.enabled === true
  const calculation = active && !sample ? calculateConfiguration(catalogue, configuration) : null
  const configurationAvailable = !calculation || (!calculation.issues.length && !calculation.gates.length)

  function update(next) {
    const reconciled = reconcileConfiguration(catalogue, next)
    setConfiguration(reconciled)
    saveDraft(reconciled, false)
  }

  function updateCycle(nextAnnual) {
    update({ ...configuration, billingCycle: nextAnnual ? billingCycles.annual : billingCycles.monthly })
  }

  function choosePlan(code) {
    const next = switchPlanPreservingCapacity(catalogue, configuration, code)
    update(next)
  }

  function configureComparisonAddon(code, addon) {
    const next = switchPlanPreservingCapacity(catalogue, configuration, code)
    if (addon.eligible?.includes(code) && !next.moduleAddons.includes(addon.id)) {
      next.moduleAddons.push(addon.id)
    }
    update(next)
    requestAnimationFrame(() => {
      const section = document.getElementById('build-subscription')
      const target = addon?.key ? document.getElementById(`configure-${addon.key}`) : null
      const destination = target ?? section
      destination?.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' })
      const input = target?.querySelector('input[type="number"]:not(:disabled)')
      if (input) input.focus({ preventScroll: true })
      else section?.focus({ preventScroll: true })
    })
  }

  function chooseAction(plan) {
    const next = active ? switchPlanPreservingCapacity(catalogue, configuration, plan.code) : emptyConfiguration(plan.code, cycle)
    return {
      to: withPreferredPlan(registrationPaths.account, plan.code),
      onClick: () => saveDraft(next, false),
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <div className="stoxa-pricing-surface space-y-13 sm:space-y-17">
        <div className="space-y-6 sm:space-y-7">
          <header className="public-glass relative overflow-hidden rounded-panel px-5 py-7 sm:px-9 sm:py-9">
            <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-accent/75" />
            <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5">
              <div>
                <h1 tabIndex={-1} className="text-[clamp(2.65rem,5vw,3.7rem)] leading-none font-[740] tracking-[-.055em] text-heading focus:outline-none">
                  Pricing
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-relaxed sm:text-base">
                  Compare STOXA plans. Prices are in Kenyan shillings for one organisation.
                </p>
              </div>
              <div>
                <p aria-hidden="true" className="mb-1.5 text-xs font-semibold text-body">Billing cycle</p>
                <BillingToggle annual={annual} onChange={updateCycle} label="Plan billing cycle"
                  annualDiscount={commonAnnualDiscount(catalogue.plans)} />
              </div>
            </div>
            <nav aria-label="Pricing sections" className="mt-5 flex flex-wrap gap-1 border-t border-accent/25 pt-3">
              {pricingNavigation.filter(([label]) => active || label !== 'Configure').map(([label, to]) => (
                <Link
                  key={to}
                  to={to}
                  preventScrollReset
                  aria-current={hash === to ? 'location' : undefined}
                  className="inline-flex min-h-10 items-center rounded-lg px-2.5 text-sm font-semibold text-body hover:bg-panel hover:text-heading aria-[current=location]:bg-panel aria-[current=location]:text-heading"
                >
                  {label}
                </Link>
              ))}
            </nav>
          </header>

          <section id="subscription-plans" aria-labelledby="subscription-plans-heading" tabIndex={-1} className="scroll-mt-8 focus:outline-none">
            <div className="mb-3 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
              <h2 id="subscription-plans-heading" className="text-xl font-bold tracking-tight text-heading">Subscription plans</h2>
              <div className="flex flex-wrap gap-2">
                <PricingJumpLink to="#platform-comparison">Compare plans</PricingJumpLink>
                {active && <PricingJumpLink to="#build-subscription">Configure your plan</PricingJumpLink>}
              </div>
            </div>
            <m.ul
              className="grid gap-4 min-[560px]:grid-cols-2 min-[1100px]:grid-cols-4"
              initial={reduceMotion ? false : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.24 }}
            >
              {catalogue.plans.map(plan => {
                const canPurchase = canPurchasePlan(catalogue, plan.code, cycle)
                return (
                <li key={plan.code} className="min-w-0">
                  <PricingCard
                    plan={plan}
                    annual={annual}
                    taxMode={catalogue.tax.mode}
                    catalogueModules={catalogue.modules}
                    trialAvailable={trialAvailable}
                    reserveTrialStrip={trialAvailable}
                    chooseAction={canPurchase ? chooseAction(plan) : null}
                  >
                    {active && canPurchase && <Button
                      to="#build-subscription"
                      variant="outline"
                      preventScrollReset
                      onClick={() => choosePlan(plan.code)}
                      className="w-full px-2! text-xs"
                    >
                      Configure {plan.name}
                    </Button>}
                    {!canPurchase && <p className="text-sm">Currently unavailable for checkout</p>}
                  </PricingCard>
                </li>
                )
              })}
            </m.ul>
            {trialAvailable && catalogue.trialVerificationAmountMinor === trialVerificationAmountMinor && (
              <p className="mt-4 text-xs leading-relaxed text-body/90">
                Eligible Enterprise trials require a {formatKes(trialVerificationAmountMinor)} payment-method verification charge.
              </p>
            )}
          </section>
        </div>

        <Section id="platform-foundation" title="Included in every plan">
          <ul className="grid grid-cols-1 gap-x-6 gap-y-5 rounded-card border border-accent/30 bg-surface/70 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
            {foundation.map(([icon, title, description]) => (
              <li key={title} className="flex min-w-0 items-start gap-3">
                <WorkspaceIcon name={icon} className="mt-0.5 size-5 shrink-0 text-body" />
                <div>
                  <h3 className="text-sm font-bold text-heading">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <PlanComparisonExplorer
          plans={catalogue.plans}
          catalogue={catalogue}
          cycle={cycle}
          onConfigure={configureComparisonAddon}
          renderStart={plan => canPurchasePlan(catalogue, plan.code, cycle) ? (
            <Button
              {...chooseAction(plan)}
              variant="outline"
              className="px-2! text-xs"
              aria-label={'Choose ' + plan.name}
            >
              Choose
            </Button>
          ) : <span className="text-xs">Currently unavailable</span>}
        />

        {active ? <PlanConfigurationStudio
          id="build-subscription"
          catalogue={catalogue}
          configuration={configuration}
          onChange={update}
          summaryFooterNote={sample ? 'This is a local estimate. Payment requires a backend-confirmed quote.' :
            configurationAvailable ? 'Review the confirmed quote before paying.' : 'Checkout is unavailable for this configuration.'}
          summaryExtra={configuration.moduleAddons.length > 0 && (
            <ul aria-label="Selected module add-ons" className="space-y-1">
              {configuration.moduleAddons.map(id => {
                const addon = catalogue.moduleAddons.find(item => item.id === id)
                return addon && (
                  <li key={id} className="flex flex-wrap items-center justify-between gap-x-2 text-sm">
                    <span>{addon.name}</span>
                    <Button variant="ghost" className="px-2!" aria-label={'Remove ' + addon.name}
                      onClick={() => update({ ...configuration, moduleAddons: configuration.moduleAddons.filter(item => item !== id) })}>
                      Remove
                    </Button>
                  </li>
                )
              })}
            </ul>
          )}
          primaryAction={configurationAvailable ? {
            label: 'Continue with this plan',
            to: withPreferredPlan(registrationPaths.account, configuration.planCode),
            onClick: () => saveDraft(configuration, false),
          } : null}
        /> : <Section id="build-subscription" title="Subscription add-ons"
          description="Checkout currently supports the published base plans." />}

        <section id="enterprise" aria-labelledby="enterprise-heading" className="grid items-start gap-6 rounded-card border border-accent/35 bg-panel/65 p-5 sm:p-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
          <div>
            <h2 id="enterprise-heading" className="text-2xl font-bold tracking-tight text-heading sm:text-3xl">Enterprise</h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed">
              For organisations managing multiple locations, larger teams or a more involved implementation.
            </p>
            <Button className="mt-4" to={publicPaths.contact}>Contact sales</Button>
          </div>
          <ul className="grid gap-x-5 gap-y-4 sm:grid-cols-2">
            {enterprise.map(([, title, detail]) => (
              <li key={title}>
                <h3 className="text-sm font-bold text-heading">{title}</h3>
                <p className="mt-0.5 text-sm leading-relaxed">{detail}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="get-started" aria-labelledby="get-started-heading"
          className="flex flex-wrap items-center justify-between gap-4 border-t border-accent/35 pt-6">
          <div>
            <h2 id="get-started-heading" className="text-xl font-bold tracking-tight text-heading">Ready to choose a plan?</h2>
            <p className="mt-1 text-sm">Review the options above or talk to STOXA about what you need.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <Button to="#subscription-plans" preventScrollReset>View plans</Button>
            <Button variant="outline" to={publicPaths.demo}>View Demo</Button>
            <Button variant="secondary" to={publicPaths.contact}>Contact sales</Button>
          </div>
        </section>
      </div>
    </LazyMotion>
  )
}
