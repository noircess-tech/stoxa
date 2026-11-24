import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useId, useState } from 'react'
import { faqEntries } from '../data/faq.js'

export default function FAQSection() {
  const [expandedId, setExpandedId] = useState(null)
  const accordionId = useId()
  const reduceMotion = useReducedMotion()

  return (
    <section
      id="faq"
      aria-labelledby="faq-title"
      className="public-glass section-spacing grid gap-6 rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
        sm:rounded-panel lg:grid-cols-[minmax(12rem,0.42fr)_minmax(0,1fr)] lg:gap-10"
    >
      <h2 id="faq-title" className="section-heading">Frequently asked questions</h2>

      <LazyMotion features={domAnimation}>
        <ul className="grid min-w-0 gap-3">
          {faqEntries.map(({ id, question, answer }) => {
            const isExpanded = expandedId === id
            const answerId = `${accordionId}-${id}`

            return (
              <li key={id} className="public-inset rounded-card">
                <h3>
                  <button
                    type="button"
                    className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-card
                      px-4 py-3 text-left font-semibold text-heading hover:bg-raised/40 aria-expanded:bg-panel/50
                      sm:gap-4 sm:px-5"
                    aria-expanded={isExpanded}
                    aria-controls={answerId}
                    onClick={() => setExpandedId(current => current === id ? null : id)}
                  >
                    <span>{question}</span>
                    <span
                      aria-hidden="true"
                      className="public-raised grid size-8 shrink-0 place-items-center rounded-control text-lg leading-none"
                    >
                      {isExpanded ? '−' : '+'}
                    </span>
                  </button>
                </h3>
                <m.div
                  id={answerId}
                  aria-hidden={!isExpanded}
                  inert={!isExpanded}
                  className="overflow-hidden"
                  initial={false}
                  animate={{ height: isExpanded ? 'auto' : 0, opacity: isExpanded ? 1 : 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.22, ease: 'easeOut' }}
                >
                  <p className="max-w-[68ch] px-4 pt-2 pb-5 text-sm leading-relaxed text-body/90 sm:px-5">
                    {answer}
                  </p>
                </m.div>
              </li>
            )
          })}
        </ul>
      </LazyMotion>
    </section>
  )
}
