import { NavLink } from 'react-router-dom'
import { LayoutGrid, MonitorSmartphone, ShieldCheck } from 'lucide-react'
import { securitySections } from '../../utils/securityConstants.js'

const icons = { overview: LayoutGrid, sessions: MonitorSmartphone, mfa: ShieldCheck }

export default function SecuritySidebar({ basePath = '' }) {
  return (
    <nav aria-label="Security sections" className="flex gap-2 overflow-x-auto pb-1 lg:grid lg:gap-1 lg:overflow-visible lg:pb-0">
      {securitySections.map(section => {
        const to = section.path ? `${basePath}/${section.path}` : basePath
        const Icon = icons[section.id] || LayoutGrid
        return (
          <NavLink key={section.id} to={to} end={!section.path}
            className={({ isActive }) => `flex min-h-11 shrink-0 items-center gap-2 rounded-control px-3 text-sm font-medium whitespace-nowrap transition-colors ${isActive ? 'bg-panel text-heading' : 'text-body hover:bg-panel/60 hover:text-heading'}`}>
            <Icon size={18} className="shrink-0" aria-hidden="true" />
            <span>{section.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
