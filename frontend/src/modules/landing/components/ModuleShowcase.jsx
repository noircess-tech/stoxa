import { Link } from 'react-router-dom'
import { productModulesPath } from '../../../constants/routePaths.js'
import { modules } from '../data/modules.js'
import ModuleCard from './ModuleCard.jsx'

const featuredModules = modules.filter(module => module.featured)

export default function ModuleShowcase() {
  return (
    <section
      id="product"
      tabIndex={-1}
      aria-labelledby="modules-title"
      className="section-spacing scroll-mt-6 focus-visible:outline-2
        focus-visible:outline-offset-4 focus-visible:outline-accent"
    >
      <div id="modules" className="flex flex-col items-start justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h2 id="modules-title" className="section-heading">
            Core modules
          </h2>
          <p className="mt-2 max-w-[52ch] text-sm leading-relaxed text-body sm:text-base">
            Start with the essentials and expand as your operations grow.
          </p>
        </div>
        <Link
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-semibold text-accent transition-colors hover:text-heading"
          to={productModulesPath}
        >
          View all modules
        </Link>
      </div>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-label="Core STOXA modules">
        {featuredModules.map(module => (
          <li key={module.name}><ModuleCard module={module} /></li>
        ))}
      </ul>
    </section>
  )
}
