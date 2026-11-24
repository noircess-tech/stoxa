import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import PlanComparisonTable from '../../subscriptions/components/PlanComparisonTable.jsx'
import BillingToggle from '../components/BillingToggle.jsx'
import PricingCard from '../components/PricingCard.jsx'
import { modules } from '../data/modules.js'

const moduleNames = modules.map(module => module.name)

export default function PricingPage() {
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

      <section className="mt-8" aria-labelledby="plans-title">
        <h2 id="plans-title" className="text-xl font-bold text-heading">Subscription plans</h2>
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

      <section className="section-spacing" aria-labelledby="comparison-title">
        <h2 id="comparison-title" className="section-heading">Compare plan inclusions</h2>
        <div className="mt-5">
          <PlanComparisonTable plans={previewPlans} moduleNames={moduleNames} />
        </div>
      </section>
    </>
  )
}
