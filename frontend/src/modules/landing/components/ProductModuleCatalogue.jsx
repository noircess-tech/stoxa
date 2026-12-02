import { publicApplications } from '../../workspace/applications/application.registry.js'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import { ModuleGlyph } from './ModuleIcon.jsx'

export function PublicApplicationIcon({ app, className = '' }) {
  return (
    <span className={`inline-grid shrink-0 place-items-center rounded-control border border-accent/25 bg-panel/55 text-accent ${className}`}
      aria-hidden="true">
      {app.workspaceIcon ? <WorkspaceIcon name={app.icon} /> : <ModuleGlyph icon={app.icon} />}
    </span>
  )
}

export default function ProductModuleCatalogue({ compact = false }) {
  return (
    <section id={compact ? 'industry-applications' : 'modules'} tabIndex={-1}
      aria-labelledby={compact ? 'industry-applications-title' : 'product-modules-title'} className="scroll-mt-28 outline-none">
      <h2 className="section-heading" id={compact ? 'industry-applications-title' : 'product-modules-title'}>
        {compact ? 'One platform. Connected operations.' : 'Everything works together.'}
      </h2>
      {!compact && <p className="mt-3 text-lg">Individual applications. Connected capabilities.</p>}
      <ul aria-label="STOXA modules" className={`mt-7 grid border-t border-accent/20 sm:grid-cols-2
        ${compact ? 'gap-x-5 lg:grid-cols-5' : 'gap-x-8 lg:grid-cols-3'}`}>
        {publicApplications.map(app => (
          <li key={app.id} className={`flex min-w-0 items-start border-b border-accent/15 ${compact ? 'items-center gap-2 py-3' : 'gap-4 py-6'}`}>
            <PublicApplicationIcon app={app} className={compact ? 'size-9 [&_svg]:size-[18px]' : 'size-12 [&_svg]:size-6'} />
            <div className="min-w-0">
              <h3 className="font-semibold text-heading">{app.name}</h3>
              {!compact && <p className="mt-1 text-sm leading-relaxed">{app.description}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
