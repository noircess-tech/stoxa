import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { contactFaqPath, publicPaths, registrationPaths } from '../../../constants/routePaths.js'

export default function CTASection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="closing-title"
      className="public-glass section-spacing rounded-card p-6 sm:rounded-panel sm:p-10"
    >
      <LazyMotion features={domAnimation}>
        <m.div
          className="flex flex-col items-start gap-5 lg:flex-row lg:items-center lg:justify-between"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
        >
          <div>
            <h2 id="closing-title" className="text-[clamp(1.5rem,3vw,2.15rem)] leading-tight font-bold tracking-tight text-heading">
              Start with the modules your business needs.
            </h2>
            <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-body sm:text-base">
              Register your organisation in minutes or talk to us about a tailored rollout.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Button to={registrationPaths.account}>Get Started</Button>
            <Button variant="secondary" to={publicPaths.contact}>Contact Us</Button>
            <Link className="inline-flex min-h-11 items-center px-1 text-sm font-semibold text-accent hover:underline" to={contactFaqPath}>
              View FAQs
            </Link>
          </div>
        </m.div>
      </LazyMotion>
    </section>
  )
}
