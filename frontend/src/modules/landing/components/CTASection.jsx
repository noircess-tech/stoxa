import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'

export default function CTASection() {
  const reduceMotion = useReducedMotion()

  return (
    <section
      aria-labelledby="closing-title"
      className="public-glass section-spacing rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] sm:rounded-panel"
    >
      <LazyMotion features={domAnimation}>
        <m.div
          className="flex flex-col items-start gap-5 sm:flex-row sm:items-center sm:justify-between"
          initial={reduceMotion ? false : { opacity: 0, y: 8 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
        >
          <div>
            <h2 id="closing-title" className="section-heading">Find the right modules for your
               organisation.</h2>
            <p className="mt-3 max-w-[56ch] leading-relaxed text-body/90">
              Talk to us about the modules and plans that fit the way your organisation works.
            </p>
          </div>
          <Link className="public-action public-action-primary shrink-0" to={publicPaths.contact}>
            Contact Us
          </Link>
        </m.div>
      </LazyMotion>
    </section>
  )
}
