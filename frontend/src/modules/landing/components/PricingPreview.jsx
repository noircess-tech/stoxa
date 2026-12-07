import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import { commonAnnualDiscount } from '../../subscriptions/services/subscriptionPricingService.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import BillingToggle from './BillingToggle.jsx'
import PricingCard from './PricingCard.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'

export default function PricingPreview() {
  const { publicCatalogue, publicCatalogueLoading, billingCycle, setBillingCycle } = useSubscriptionConfiguration()
  const annual = billingCycle === billingCycles.annual
  const reduceMotion = useReducedMotion()
  const trialAvailable = publicCatalogue?.trialOffer?.enabled === true

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="stoxa-pricing-surface section-spacing scroll-mt-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 id="pricing-title" className="section-heading">Simple plans</h2>
          <p className="mt-2 text-sm text-body sm:text-base">
            Every price is per organisation. Switch between monthly and annual billing anytime.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {publicCatalogue && !publicCatalogueLoading && <BillingToggle annual={annual}
            annualDiscount={commonAnnualDiscount(publicCatalogue.plans)}
            onChange={nextAnnual => setBillingCycle(nextAnnual ? billingCycles.annual : billingCycles.monthly)} />}
          <Link
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-heading"
            to={publicPaths.pricing}
          >
            Compare plans
          </Link>
        </div>
      </div>

      {publicCatalogueLoading ? <Spinner className="mt-4" label="Loading subscription plans" /> : publicCatalogue ? (
      <LazyMotion features={domAnimation}>
        <m.ul
          aria-label="STOXA plans"
          className="mt-6 grid gap-4 min-[560px]:grid-cols-2 min-[1100px]:grid-cols-4"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
        >
          {publicCatalogue.plans.map(plan => (
            <li key={plan.code} className="min-w-0">
              <PricingCard
                plan={plan}
                annual={annual}
                taxMode={publicCatalogue.tax.mode}
                trialAvailable={trialAvailable}
                reserveTrialStrip={trialAvailable}
                highlighted={plan.code === 'GROWTH'}
                catalogueModules={publicCatalogue.modules}
                comparisonTo={publicPaths.pricing + '#platform-comparison'}
              />
            </li>
          ))}
        </m.ul>
      </LazyMotion>
      ) : <p className="mt-4 text-sm" role="status">Subscription plans are currently unavailable.</p>}
    </section>
  )
}
