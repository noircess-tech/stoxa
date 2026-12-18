import { Link } from 'react-router-dom'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import { usePersonalisation } from '../../workspace/features/personalisation/usePersonalisation.js'
import DesktopLauncher from '../../workspace/components/desktop/DesktopLauncher.jsx'
import { useDesktopWorkspace } from '../../workspace/layouts/useDesktopWorkspace.js'
import { getAdminDesktopApplications } from '../config/adminDesktopApplications.js'
import { greeting } from '../../workspace/utils/greeting.js'
import AdminBadge from '../components/AdminBadge.jsx'
import { getAdminModulesForRole } from '../config/adminModuleCatalog.js'
import { adminPath } from '../config/adminNavigation.js'

const iconSizes = {
  small: { container: 'size-10', icon: 20 },
  regular: { container: 'size-12', icon: 24 },
  large: { container: 'size-14', icon: 28 },
}

function PlannedApplication({ module, iconSize }) {
  const Icon = module.icon
  const size = iconSizes[iconSize] ?? iconSizes.regular
  return (
    <li className="min-w-0">
      <article className="workspace-frame flex h-full min-h-29 items-start gap-3 rounded-card p-4 sm:p-5">
        <span className={`workspace-tile grid shrink-0 place-items-center rounded-[.9rem] text-heading ${size.container}`} aria-hidden="true">
          <Icon size={size.icon} strokeWidth={1.5} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1">
            <h3 className="text-[.95rem] leading-snug font-semibold text-heading">{module.name}</h3>
            <span className="text-xs text-(--muted)">Planned</span>
          </div>
          <p className="mt-1.5 text-sm leading-relaxed text-body">{module.description}</p>
        </div>
      </article>
    </li>
  )
}

export default function AdminHomePage() {
  const { state } = useAdminAuth()
  const { preferences: { layout, menuLayouts, iconSize } } = usePersonalisation()
  const activeLayout = menuLayouts?.homeLauncher ?? layout
  const desktop = useDesktopWorkspace()
  if (desktop) return <DesktopLauncher applications={getAdminDesktopApplications(state)} />
  const explicitModuleIds = Array.isArray(state.permissions)
    ? state.permissions.filter(permission => typeof permission === 'string' && /^PM-\d{2}$/.test(permission))
    : []
  const modules = getAdminModulesForRole(state.role, {
    placement: 'grid',
    authorisedIds: explicitModuleIds.length ? explicitModuleIds : undefined,
  })

  return (
    <div className="space-y-9">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2.5">
            <p className="text-sm font-medium text-(--muted)">Platform administration</p>
            <AdminBadge role={state.role} />
          </div>
          <h1 className="mt-2 text-[clamp(2rem,5vw,2.75rem)] leading-tight font-semibold tracking-[-.045em] text-heading">
            {greeting(state.account?.firstName)}
          </h1>
          <p className="mt-2 max-w-xl text-sm leading-relaxed text-body">
            Your platform workspace brings the tools for your role together.
          </p>
        </div>
        <Link to={adminPath('account')}
          className="workspace-button-secondary inline-flex min-h-11 items-center justify-center rounded-control border px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-accent">
          Open Account
        </Link>
      </header>

      <section aria-labelledby="admin-applications" className="space-y-4 border-t border-(--workspace-divider) pt-7">
        <div>
          <h2 id="admin-applications" className="workspace-section-title">Platform applications</h2>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-body">
            Applications shown here match your administrator role. They become available as each capability is released.
          </p>
        </div>
        {modules.length ? (
          <ul data-layout={activeLayout} data-menu-id="homeLauncher" className={activeLayout === 'list'
            ? 'grid gap-3'
            : 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 xl:gap-4'}>
            {modules.map(module => <PlannedApplication key={module.id} module={module} iconSize={iconSize} />)}
          </ul>
        ) : (
          <p className="workspace-frame rounded-card p-5 text-sm text-body">
            No platform applications are assigned to this role yet. Your Account is available from the dock.
          </p>
        )}
      </section>
    </div>
  )
}
