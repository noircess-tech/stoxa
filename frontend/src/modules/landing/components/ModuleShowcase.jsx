import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useId, useState } from 'react'
import { modules } from '../data/modules.js'
import ModuleCard from './ModuleCard.jsx'

const featuredModules = modules.filter(module => module.featured)
const additionalModules = modules.filter(module => !module.featured)
const cardGrid = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3'

export default function ModuleShowcase() {
  const [showAll, setShowAll] = useState(false)
  const additionalListId = useId()
  const reduceMotion = useReducedMotion()

  return (
    <section id="modules" tabIndex={-1} aria-labelledby="modules-title"
      className="mt-[clamp(2.5rem,7vw,5rem)] scroll-mt-6 focus-visible:outline-2
        focus-visible:outline-offset-4 focus-visible:outline-[#6926a4]">
      <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
        <h2 id="modules-title" className="text-[clamp(1.9rem,4.5vw,3.4rem)] leading-[1.05]
          font-[740] tracking-[-0.05em] text-balance">
          Explore STOXA modules
        </h2>
        <button
          className="public-action public-action-secondary shrink-0 cursor-pointer"
          type="button"
          aria-expanded={showAll}
          aria-controls={additionalListId}
          onClick={() => setShowAll(open => !open)}
        >
          {showAll ? 'Show fewer modules' : `View all ${modules.length} modules`}
        </button>
      </div>

      <ul className={`mt-5 ${cardGrid}`} aria-label="Featured STOXA modules">
        {featuredModules.map(({ name, description }) => (
          <li key={name}><ModuleCard name={name} description={description} /></li>
        ))}
      </ul>

      <div id={additionalListId} aria-hidden={!showAll}>
        <LazyMotion features={domAnimation}>
          <AnimatePresence initial={false}>
            {showAll && (
              <m.ul
                key="additional-modules"
                className={`mt-3 ${cardGrid}`}
                aria-label="More STOXA modules"
                initial={reduceMotion ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduceMotion ? 0 : 0.2, ease: 'easeOut' }}
              >
                {additionalModules.map(({ name, description }) => (
                  <li key={name}><ModuleCard name={name} description={description} /></li>
                ))}
              </m.ul>
            )}
          </AnimatePresence>
        </LazyMotion>
      </div>
    </section>
  )
}
