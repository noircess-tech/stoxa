import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'

const legalLinkClass = 'break-words font-semibold text-heading underline underline-offset-4'

export default function LegalDocumentPage({ document }) {
  return (
    <article aria-labelledby="legal-title" className="public-glass mx-auto max-w-4xl rounded-card p-[clamp(1.125rem,5vw,3.5rem)] sm:rounded-panel">
      <header>
        <p className="mb-3 text-sm font-bold text-accent">In effect</p>
        <h1 id="legal-title" tabIndex={-1} className="section-heading">{document.title}</h1>
        <p className="mt-4 leading-relaxed text-body">{document.introduction}</p>
      </header>

      <div className="mt-8 grid gap-7">
        {document.sections.map(({ title, paragraphs, items, links }) => (
          <section key={title} className="border-t border-accent/25 pt-5">
            <h2 className="text-xl font-bold text-heading">{title}</h2>
            {paragraphs?.map(paragraph => <p key={paragraph} className="mt-3 leading-relaxed text-body">{paragraph}</p>)}
            {items && (
              <ul className="mt-3 grid list-disc gap-2 pl-5 leading-relaxed text-body">
                {items.map(item => <li key={item}>{item}</li>)}
              </ul>
            )}
            {links && (
              <ul className="mt-3 grid justify-items-start gap-2">
                {links.map(({ label, href, to }) => (
                  <li key={to ?? href}>
                    {to ? (
                      <Link to={to} className={legalLinkClass}>{label}</Link>
                    ) : (
                      <a href={href} className={legalLinkClass}>{label}</a>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
      <Link className="public-action public-action-secondary mt-8" to={publicPaths.contact}>Contact STOXA</Link>
    </article>
  )
}
