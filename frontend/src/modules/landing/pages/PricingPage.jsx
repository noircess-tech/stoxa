import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import PlanComparisonTable, { comparisonPlanLink } from '../../subscriptions/components/PlanComparisonTable.jsx'
import SubscriptionSummary from '../../subscriptions/components/SubscriptionSummary.jsx'
import { emptyConfiguration } from '../../subscriptions/data/subscriptionConfiguration.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import BillingToggle from '../components/BillingToggle.jsx'
import PricingCard from '../components/PricingCard.jsx'
import PricingJumpLink from '../components/PricingJumpLink.jsx'
import { modules } from '../data/modules.js'
import { draftCatalogue } from '../../subscriptions/context/SubscriptionConfigurationContext.jsx'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import ConfiguredPricingPage from './ConfiguredPricingPage.jsx'

const moduleNames = modules.map(module => module.name)

export default function PricingPage() {
  const { catalogue } = useSubscriptionConfiguration()
  const expansion = catalogue ?? draftCatalogue
  return expansion ? <ConfiguredPricingPage catalogue={expansion} /> : <PublishedPricingPage />
}

function PublishedPricingPage() {
  const { draft, saveDraft } = useSubscriptionConfiguration()
  const [annual, setAnnual] = useState(draft?.billingCycle === billingCycles.annual)
  const [planCode, setPlanCode] = useState(draft?.planCode ?? previewPlans[0].code)
  const selected = previewPlans.find(plan => plan.code === planCode) ?? previewPlans[0]
  const cycle = annual ? billingCycles.annual : billingCycles.monthly
  const reduceMotion = useReducedMotion()

  function chooseCycle(nextAnnual) {
    setAnnual(nextAnnual)
    saveDraft(emptyConfiguration(selected.code, nextAnnual ? billingCycles.annual : billingCycles.monthly), false)
  }

  function choosePlan(code) {
    setPlanCode(code)
    saveDraft(emptyConfiguration(code, cycle), false)
  }

  return (
    <>
      <header className="public-glass flex flex-col items-start gap-5 rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
        sm:rounded-panel lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 tabIndex={-1} className="section-heading">Pricing</h1>
          <p className="mt-3 max-w-[55ch] leading-relaxed text-body/90">
            Compare all four STOXA plans. Every price shown is for one organisation.
          </p>
        </div>
        <BillingToggle annual={annual} onChange={chooseCycle} />
        <p className="sr-only" role="status">{annual ? 'Showing annual totals.' : 'Showing monthly prices.'}</p>
      </header>

      <section id="subscription-plans" className="mt-8 scroll-mt-8 focus:outline-none" aria-labelledby="plans-title" tabIndex={-1}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="plans-title" className="text-xl font-bold text-heading">Subscription plans</h2>
          <div className="flex flex-wrap gap-2">
            <PricingJumpLink to="#platform-comparison">Compare plans</PricingJumpLink>
            <PricingJumpLink to="#build-subscription">Configure subscription</PricingJumpLink>
          </div>
        </div>
        <LazyMotion features={domAnimation}>
          <m.ul
            className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
          >
            {previewPlans.map(plan => (
              <li key={plan.code} className="min-w-0">
                <PricingCard plan={plan} annual={annual}>
                  <Link className="public-action public-action-primary mt-5" to={withPreferredPlan(registrationPaths.account, plan.code)}
                    onClick={() => choosePlan(plan.code)}>
                    Choose {plan.name}
                  </Link>
                </PricingCard>
              </li>
            ))}
          </m.ul>
        </LazyMotion>
      </section>

      <section id="platform-comparison" className="section-spacing scroll-mt-8 focus:outline-none"
        aria-labelledby="comparison-title" tabIndex={-1}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 id="comparison-title" className="section-heading">Compare plan inclusions</h2>
          <PricingJumpLink to="#subscription-plans" back>Back to plans</PricingJumpLink>
        </div>
        <PlanComparisonTable plans={previewPlans} moduleNames={moduleNames} annual={annual}
          renderStart={plan => (
            <Link to={withPreferredPlan(registrationPaths.account, plan.code)} className={comparisonPlanLink}
              onClick={() => choosePlan(plan.code)} aria-label={'Choose ' + plan.name}>
              Choose<span className="hidden lg:inline">{plan.name}</span>
            </Link>
          )} />
      </section>

      <section id="build-subscription" className="section-spacing scroll-mt-8 focus:outline-none"
        aria-labelledby="configure-subscription-title" tabIndex={-1}>
        <h2 id="configure-subscription-title" className="section-heading">Configure your subscription</h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed">
          Choose a plan and billing cycle. Module and capacity add-ons are currently unavailable.
        </p>
        <div className="mt-5 grid items-start gap-4 lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
          <div className="public-inset space-y-4 rounded-card p-4 sm:p-5">
            <fieldset>
              <legend className="mb-3 text-sm font-bold text-heading">Subscription plan</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {previewPlans.map(plan => (
                  <label key={plan.code} className="flex min-h-12 cursor-pointer items-center gap-2.5 rounded-lg border border-accent/35 px-3 text-sm font-semibold text-heading has-checked:border-accent has-checked:bg-panel">
                    <input type="radio" name="published-configuration-plan" className="accent-accent" checked={selected.code === plan.code}
                      onChange={() => choosePlan(plan.code)} />
                    {plan.name}
                  </label>
                ))}
              </div>
            </fieldset>
            <BillingToggle annual={annual} onChange={chooseCycle} />
          </div>
          <div className="grid min-w-0 gap-3">
            <SubscriptionSummary plan={selected} cycle={cycle} />
            <Link className="public-action public-action-primary"
              to={withPreferredPlan(registrationPaths.account, selected.code)} onClick={() => choosePlan(selected.code)}>
              Choose {selected.name}
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
