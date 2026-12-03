import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import Button from '../../../components/ui/Button.jsx'
import { publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import InventoryPreview from './InventoryPreview.jsx'

export default function HeroSection() {
  const reduceMotion = useReducedMotion()

  return (
    <LazyMotion features={domAnimation}>
      <m.section
        aria-labelledby="stoxa-hero-title"
        className="pt-[clamp(2rem,6vw,4.5rem)] text-center"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
      >
        <p className="inline-flex items-center rounded-full border border-accent/20 bg-surface px-3.5 py-1 text-xs font-medium text-body">
          Web &amp; Mobile · KES Pricing · M-Pesa &amp; Card
        </p>

        <h1
          id="stoxa-hero-title"
          className="mx-auto mt-5 max-w-[16ch] text-[clamp(2.45rem,6.5vw,5.25rem)] leading-[0.98]
            font-bold tracking-[-0.05em] text-balance text-heading"
        >
          Business Operations.{' '}
          <span className="block text-accent">Connected. Simplified.</span>
        </h1>

        <p className="mx-auto mt-5 max-w-[46ch] text-[clamp(1rem,1.45vw,1.125rem)] leading-relaxed text-pretty text-body">
          Unify inventory, point of sale, finance, and teams in one fast workspace built for modern organisations.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 min-[481px]:flex-row">
          <Button to={registrationPaths.account}>Get Started</Button>
          <Button variant="secondary" to={publicPaths.demo}>View Demo</Button>
        </div>

        <InventoryPreview />
      </m.section>
    </LazyMotion>
  )
}
