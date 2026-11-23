import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'

export default function HeroSection() {
  const reduceMotion = useReducedMotion()

  return (
    <LazyMotion features={domAnimation}>
      <m.section
        aria-labelledby="stoxa-hero-title"
        className="rounded-[clamp(1.25rem,3vw,2.5rem)] border border-white/90
          bg-linear-to-br from-white/85 to-white/45 px-[clamp(1rem,5vw,4.5rem)]
          py-[clamp(2.75rem,7.5vw,6.75rem)] text-center backdrop-blur-lg
          shadow-[0_28px_72px_-40px_#4e217959,inset_0_1px_0_white]"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4, ease: 'easeOut' }}
      >
        <p className="text-[clamp(0.7rem,1.1vw,0.84rem)] font-bold tracking-[0.14em] text-[#60278f] uppercase">
          Enterprise Software, Reimagined.
        </p>
        <h1 id="stoxa-hero-title" className="mt-[1.05rem] text-[clamp(2.45rem,7vw,6rem)] leading-[0.99]
          font-[760] tracking-[-0.058em] text-balance sm:tracking-[-0.072em]">
          Business Operations.{' '}
          <span className="block text-[#6926a4]">Connected. Simplified.</span>
        </h1>
        <p className="mx-auto mt-[clamp(1rem,3vw,1.85rem)] max-w-[61ch]
          text-[clamp(0.985rem,1.5vw,1.12rem)] leading-[1.7] text-pretty text-[#51445e]">
          STOXA is an enterprise software platform designed to streamline operations, connect business processes, and give
          organisations greater visibility and control. By bringing essential business functions into one connected environment,
          STOXA helps organisations simplify complexity, improve efficiency, and operate with confidence.
        </p>
        <div className="mt-[clamp(1.45rem,4vw,2.4rem)] flex flex-col flex-wrap justify-center gap-3 min-[481px]:flex-row">
          <a className="public-action public-action-primary" href="#product">
            Explore STOXA
          </a>
          <button className="public-action public-action-secondary disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-white/75" type="button" disabled>
            Request a Demo
          </button>
        </div>
      </m.section>
    </LazyMotion>
  )
}
