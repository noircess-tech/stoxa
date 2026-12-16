import { Link } from 'react-router-dom'
import {
  Users, Building2, Store, Boxes, ShieldCheck, KeyRound, ShieldAlert,
} from 'lucide-react'
import { accessApplications } from '../../utils/accessConstants.js'

const iconMap = {
  Users, Building2, Store, Boxes, ShieldCheck, KeyRound, ShieldAlert,
}

export default function ApplicationsGrid({ basePath = '', className = '' }) {
  return (
    <section className={`access-section space-y-4 ${className}`}>
      <div className="access-section-header">
        <div>
          <h2 className="access-section-title">Applications</h2>
          <p className="access-section-description">Open an application to manage its records and settings.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {accessApplications.map(app => {
          const Icon = iconMap[app.icon]
          return (
            <Link
              key={app.id}
              to={`${basePath}/${app.path}`}
              className="access-app-tile"
              aria-label={app.label}
            >
              <div className="access-app-icon">
                <Icon size={20} />
              </div>
              <span className="leading-tight">{app.label}</span>
            </Link>
          )
        })}
      </div>
    </section>
  )
}
