import { Link, useLocation } from 'react-router-dom'
import {
  LayoutGrid, Users, ShieldCheck, KeyRound, Building2, Store, Boxes, ShieldAlert, LogOut, ChevronRight,
} from 'lucide-react'
import { accessSections, getSubNavigation } from '../../utils/accessConstants.js'

const icons = {
  overview: LayoutGrid,
  users: Users,
  roles: ShieldCheck,
  permissions: KeyRound,
  departments: Building2,
  'business-units': Store,
  modules: Boxes,
  'audit-logs': ShieldAlert,
  security: LogOut,
}

const sectionPermissions = {
  users: ['IDENTITY.USER.READ'],
  roles: ['IDENTITY.ROLE.READ'],
  permissions: ['IDENTITY.PERMISSION.READ'],
  departments: ['IDENTITY.DEPARTMENT.READ'],
  'business-units': ['IDENTITY.BUSINESS_UNIT.READ'],
  modules: ['SETTINGS.MODULE.READ', 'IDENTITY.PERMISSION.READ'],
  'audit-logs': ['AUDIT.LOG.READ'],
  security: ['SECURITY.SESSION.READ'],
}

export default function AccessSidebar({ basePath, isMobile = false }) {
  const { pathname } = useLocation()

  const sections = [
    ...accessSections,
    { id: 'audit-logs', label: 'Audit Logs', path: 'audit-logs', description: 'Review access and security events.' },
    { id: 'security', label: 'Security', path: 'security', description: 'Sessions, MFA, and sign-in protection.' },
  ]

  return (
    <nav aria-label="Access sections" className="flex flex-col gap-1">
      {sections.map(section => {
        const to = section.path ? `${basePath}/${section.path}` : basePath
        const Icon = icons[section.id] || LayoutGrid
        const isActive = pathname === to || (section.path && pathname.startsWith(`${to}/`))
        const required = sectionPermissions[section.path]

        if (required) return null

        const subNav = getSubNavigation(section.id)
        const showSubNav = subNav.length > 0 && isActive

        const navClass = `flex min-h-11 shrink-0 flex-col items-center gap-1 rounded-control px-2 py-2 text-[11px] font-medium text-center transition-colors lg:min-w-0 lg:flex-row lg:justify-start lg:gap-2 lg:px-3 lg:py-0 lg:min-h-11 lg:text-sm lg:text-left ${isActive ? 'bg-[var(--color-access-panel)] text-[var(--color-access-heading)]' : 'text-[var(--color-access-body)] hover:bg-[var(--color-access-surface)/60 hover:text-[var(--color-access-heading)]}'}`

        return (
          <div key={section.id} className="flex flex-col gap-0.5">
            <Link to={to} className={navClass}>
              <div className="flex items-center gap-3">
                <Icon size={20} className="shrink-0" aria-hidden="true" />
                <span className="leading-tight">{section.label}</span>
              </div>
            </Link>

            {showSubNav && subNav.map(sub => {
              const subTo = `${basePath}/${sub.path}`
              const subIsActive = pathname === subTo || pathname.startsWith(`${subTo}/`)
              const subClass = `flex min-h-9 shrink-0 items-center gap-1.5 rounded-[var(--color-access-radius-md)] px-3 py-1.5 text-xs font-medium transition-colors lg:pl-10 lg:pr-3 ${subIsActive ? 'bg-[var(--color-access-blue-light)] text-[var(--color-access-blue-strong)]' : 'text-[var(--color-access-body)] hover:bg-[var(--color-access-surface)/40 hover:text-[var(--color-access-heading)]}'}`

              return (
                <Link key={sub.id} to={subTo} className={subClass}>
                  <div className="flex items-center gap-3">
                    <ChevronRight size={12} className="shrink-0 opacity-40" aria-hidden="true" />
                    <Icon size={14} className="shrink-0 opacity-60" aria-hidden="true" />
                    <span className="leading-tight">{sub.label}</span>
                  </div>
                </Link>
              )
            })}
          </div>
        )
      })}
    </nav>
  )
}
