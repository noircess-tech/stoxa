import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { publicPaths } from '../../../constants/routePaths.js'
import PricingCard from './PricingCard.jsx'

export default function PricingPreview() {
  const reduceMotion = useReducedMotion()

  return (
    <section id="pricing" aria-labelledby="pricing-title" className="section-spacing scroll-mt-6">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 id="pricing-title" className="section-heading">Subscription plans</h2>
        <Link className="public-action public-action-secondary shrink-0" to={publicPaths.pricing}>Compare plans</Link>
      </div>

      <LazyMotion features={domAnimation}>
        <m.ul
          aria-label="STOXA plans"
          className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
        >
          {previewPlans.map(plan => (
            <li key={plan.code} className="min-w-0">
              <PricingCard plan={plan} />
            </li>
          ))}
        </m.ul>
      </LazyMotion>
    </section>
  )
}
