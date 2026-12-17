import { Link } from 'react-router-dom'
import { Building2, Store, Boxes, Users, ShieldCheck, KeyRound } from 'lucide-react'
import { accessApplicationGroups } from '../../utils/accessConstants.js'

const iconMap = {
  Building2,
  Store,
  Boxes,
  Users,
  ShieldCheck,
  KeyRound,
}

function ApplicationTile({ app, basePath }) {
  const Icon = iconMap[app.icon]
  const to = basePath ? `${basePath}/${app.path}` : app.path

  return (
    <article className="workspace-app-card relative h-full min-w-0 rounded-card">
      <Link
        to={to}
        className="flex h-full min-h-21 min-w-0 items-center gap-3 rounded-card px-3 py-3 focus-visible:outline-2 focus-visible:outline-accent"
      >
        <span
          className="workspace-tile grid size-12 shrink-0 place-items-center rounded-[.9rem] text-heading [&_svg]:size-6"
          aria-hidden="true"
        >
          <Icon strokeWidth={1.65} />
        </span>
        <span className="min-w-0 text-[.95rem] leading-snug font-medium wrap-anywhere text-heading">
          {app.label}
        </span>
      </Link>
    </article>
  )
}

export default function ApplicationsGrid({ basePath = '' }) {
  return (
    <section aria-labelledby="access-applications-heading" className="space-y-6">
      <h2 id="access-applications-heading" className="workspace-section-title">
        Applications
      </h2>

      <div className="space-y-6">
        {accessApplicationGroups.map(group => (
          <section key={group.id} aria-labelledby={`access-group-${group.id}`} className="space-y-3">
            <h3 id={`access-group-${group.id}`} className="text-sm font-medium text-body">
              {group.label}
            </h3>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 lg:gap-4">
              {group.applications.map(app => (
                <li key={app.id} className="min-w-0">
                  <ApplicationTile app={app} basePath={basePath} />
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </section>
  )
}
