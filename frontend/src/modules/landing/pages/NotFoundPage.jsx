import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'

export default function NotFoundPage() {
  return (
    <section className="public-glass mx-auto max-w-2xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
      sm:rounded-panel" aria-labelledby="not-found-title">
      <h1 id="not-found-title" tabIndex={-1} className="section-heading">Page not found</h1>
      <p className="mt-3 leading-relaxed text-body/90">
        Check the web address or return to the STOXA homepage.
      </p>
      <Link className="public-action public-action-primary mt-6" to={publicPaths.home}>Back to home</Link>
    </section>
  )
}
