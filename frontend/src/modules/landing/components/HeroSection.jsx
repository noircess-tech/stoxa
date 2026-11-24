import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'

export default function HeroSection() {
  const reduceMotion = useReducedMotion()

  return (
    <LazyMotion features={domAnimation}>
      <m.section
        aria-labelledby="stoxa-hero-title"
        className="public-glass rounded-card sm:rounded-panel px-[clamp(1rem,5vw,4.5rem)]
          py-[clamp(2.75rem,7.5vw,6.75rem)] text-center"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4, ease: 'easeOut' }}
      >
        <p className="text-[clamp(0.7rem,1.1vw,0.84rem)] font-bold tracking-[0.14em] text-body/90 uppercase">
          Enterprise Software, Reimagined.
        </p>
        <h1 id="stoxa-hero-title" className="mt-[1.05rem] text-heading text-[clamp(2.45rem,7vw,6rem)] leading-[0.99]
          font-[760] tracking-[-0.058em] text-balance sm:tracking-[-0.072em]">
          Business Operations.{' '}
          <span className="block text-accent">Connected. Simplified.</span>
        </h1>
        <p className="mx-auto mt-[clamp(1rem,3vw,1.85rem)] max-w-[61ch]
          text-[clamp(0.985rem,1.5vw,1.12rem)] leading-[1.7] text-pretty text-body/90">
          STOXA is an enterprise software platform designed to streamline operations, connect business processes, and give
          organisations greater visibility and control. By bringing essential business functions into one connected environment,
          STOXA helps organisations simplify complexity, improve efficiency, and operate with confidence.
        </p>
        <div className="mt-[clamp(1.45rem,4vw,2.4rem)] flex flex-col flex-wrap justify-center gap-3 min-[481px]:flex-row">
          <a className="public-action public-action-primary" href="#product">
            Explore STOXA
          </a>
          <Link className="public-action public-action-secondary" to={publicPaths.contact + '#demo'}>
            Request a Demo
          </Link>
        </div>
      </m.section>
    </LazyMotion>
  )
}
