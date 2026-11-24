import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import ModuleCard from '../components/ModuleCard.jsx'
import { modules } from '../data/modules.js'

export default function FeaturesPage() {
  return (
    <>
      <header className="public-glass rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] sm:rounded-panel">
        <h1 tabIndex={-1} className="section-heading">STOXA features</h1>
        <p className="mt-3 max-w-[60ch] leading-relaxed text-body/90">
          Explore the 12 Version 1 modules and see what each one helps your organisation do.
        </p>
      </header>

      <ul aria-label="Version 1 modules" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {modules.map(module => (
          <li key={module.name}><ModuleCard module={module} heading="h2" /></li>
        ))}
      </ul>

      <Link className="public-action public-action-primary mt-6" to={publicPaths.pricing}>
        Compare plans
      </Link>
    </>
  )
}
