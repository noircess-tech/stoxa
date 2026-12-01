import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import PlanComparisonTable, { comparisonPlanLink } from '../../subscriptions/components/PlanComparisonTable.jsx'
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
  const [annual, setAnnual] = useState(false)
  const reduceMotion = useReducedMotion()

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
        <BillingToggle annual={annual} onChange={setAnnual} />
        <p className="sr-only" role="status">{annual ? 'Showing annual totals.' : 'Showing monthly prices.'}</p>
      </header>

      <section id="subscription-plans" className="mt-8 scroll-mt-8 focus:outline-none" aria-labelledby="plans-title" tabIndex={-1}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="plans-title" className="text-xl font-bold text-heading">Subscription plans</h2>
          <PricingJumpLink to="#platform-comparison">Compare plans</PricingJumpLink>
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
                  <Link className="public-action public-action-primary mt-5" to={withPreferredPlan(registrationPaths.account, plan.code)}>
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
              aria-label={'Choose ' + plan.name}>
              Choose<span className="hidden lg:inline">{plan.name}</span>
            </Link>
          )} />
      </section>
    </>
  )
}
