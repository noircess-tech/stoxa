import { useId } from 'react'
import { getFaqGroups } from '../data/faq.js'

export default function FAQSection({ catalogue }) {
  const accordion = useId()

  return (
    <section id="faq" tabIndex={-1} aria-labelledby="faq-title"
      className="public-glass section-spacing scroll-mt-8 rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] outline-none sm:rounded-panel">
      <h2 id="faq-title" className="section-heading">Frequently asked questions</h2>
      <div className="mt-6 grid gap-6 lg:grid-cols-3 lg:items-start">
        {getFaqGroups(catalogue).map(({ id, title, entries }) => (
          <section key={id} aria-labelledby={'faq-' + id} className="min-w-0">
            <h3 id={'faq-' + id} className="mb-3 text-base font-semibold text-heading">{title}</h3>
            <div className="divide-y divide-accent/25 border-y border-accent/25">
              {entries.map(([questionId, question, answer]) => (
                <details key={questionId} name={accordion} className="group">
                  <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded-control px-1
                    py-3 text-sm font-semibold text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent [&::-webkit-details-marker]:hidden">
                    {question}
                    <span aria-hidden="true" className="shrink-0 text-base text-accent">
                      <span className="group-open:hidden">+</span><span className="hidden group-open:inline">−</span>
                    </span>
                  </summary>
                  <p className="px-1 pb-4 text-sm leading-relaxed text-body">{answer}</p>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>
    </section>
  )
}
