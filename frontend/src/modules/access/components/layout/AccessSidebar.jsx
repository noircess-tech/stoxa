import { NavLink } from 'react-router-dom'
import { LayoutGrid, Users, ShieldCheck, KeyRound, Building2, Store, Boxes } from 'lucide-react'
import { accessSections } from '../../utils/accessConstants.js'
import useAccessControl from '../../../identity/hooks/useAccessControl.js'

const icons = { overview: LayoutGrid, users: Users, roles: ShieldCheck, permissions: KeyRound, departments: Building2, 'business-units': Store, modules: Boxes }
const sectionPermissions = {
  users: ['IDENTITY.USER.READ'],
  roles: ['IDENTITY.ROLE.READ'],
  permissions: ['IDENTITY.PERMISSION.READ'],
  departments: ['IDENTITY.DEPARTMENT.READ'],
  'business-units': ['IDENTITY.BUSINESS_UNIT.READ'],
  modules: ['SETTINGS.MODULE.READ', 'IDENTITY.PERMISSION.READ'],
}

export default function AccessSidebar({ basePath }) {
  const { canAny, known } = useAccessControl()
  return (
    <nav aria-label="Access sections" className="flex gap-1 overflow-x-auto pb-1 lg:grid lg:gap-1 lg:overflow-visible lg:pb-0">
      {accessSections.map(section => {
        const to = section.path ? `${basePath}/${section.path}` : basePath
        const required = sectionPermissions[section.path]
        const allowed = !required || !known || canAny(required)
        if (!allowed) return null
        const Icon = icons[section.id] || LayoutGrid
        return (
          <NavLink key={section.id} to={to} end={!section.path}
            className={({ isActive }) => `flex min-w-[72px] shrink-0 flex-col items-center gap-1 rounded-control px-2 py-2 text-[11px] font-medium text-center transition-colors lg:min-w-0 lg:flex-row lg:justify-start lg:gap-2 lg:px-3 lg:py-0 lg:min-h-11 lg:text-sm lg:text-left ${isActive ? 'bg-panel text-heading' : 'text-body hover:bg-panel/60 hover:text-heading'}`}>
            <Icon size={20} className="shrink-0" aria-hidden="true" />
            <span className="leading-tight">{section.label}</span>
          </NavLink>
        )
      })}
    </nav>
  )
}
