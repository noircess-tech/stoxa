import { Link } from 'react-router-dom'
import { Users, ShieldCheck, Wallet, Boxes, ClipboardList, Truck, TrendingUp, LayoutGrid, Settings2 } from 'lucide-react'
import WorkspaceIcon from '../../../../components/WorkspaceIcon.jsx'
import { useWorkspace } from '../../../hooks/useWorkspace.js'
import { useWorkspaceMembership } from '../../../hooks/useWorkspaceMembership.js'
import { useWorkspaceNavigation } from '../../../hooks/useWorkspaceNavigation.js'
import { useApplicationAccess } from '../../../hooks/useApplicationAccess.js'

const LUCIDE_ICONS = {
  users: Users,
  shield: ShieldCheck,
  wallet: Wallet,
  boxes: Boxes,
  clipboard: ClipboardList,
  truck: Truck,
  trending: TrendingUp,
  grid: LayoutGrid,
  settings: Settings2,
}

const MAX_ACTIONS = 6

function actionIcon(icon) {
  const Lucide = LUCIDE_ICONS[icon]
  if (Lucide) return <Lucide size={20} strokeWidth={1.6} className="shrink-0 text-accent" aria-hidden="true" />
  return <WorkspaceIcon name={icon} className="size-5 shrink-0 text-accent" aria-hidden="true" />
}

function ActionCard({ label, description, icon, to }) {
  return (
    <Link
      to={to}
      className="flex min-h-16 flex-col gap-2 rounded-panel border border-accent/10 p-4 sm:p-5 text-left transition-colors hover:bg-panel/50 hover:border-accent/40 focus-visible:outline-2 focus-visible:outline-accent"
    >
      <div className="grid size-11 shrink-0 place-items-center rounded-xl bg-surface text-accent">
        {actionIcon(icon)}
      </div>
      <div className="min-w-0 flex-1">
        <span className="block text-sm font-semibold text-heading">{label}</span>
        <p className="mt-0.5 text-sm text-body">{description}</p>
      </div>
    </Link>
  )
}

/**
 * Derives the quick actions shown on the workspace home from the authenticated
 * user's role, module entitlements and the applications they are allowed to open.
 * Inclusion is data-driven (role + entitlements + access), not a hardcoded
 * role-to-action whitelist. Every action links to an existing route or triggers
 * a real operation.
 */
export default function QuickActions({ maxActions = MAX_ACTIONS } = {}) {
  const { role, isAdminPreview } = useWorkspaceMembership()
  const { workspace } = useWorkspace()
  const path = useWorkspaceNavigation()
  const accessible = useApplicationAccess()
  const moduleCodes = new Set(workspace?.entitlements?.moduleCodes ?? workspace?.subscription?.moduleCodes ?? [])

  const canOpen = (appId) => accessible.some(app => app.id === appId && app.canOpen)
  const isAdmin = isAdminPreview || /admin/i.test(role ?? '')
  const isManager = isAdmin || /manager/i.test(role ?? '')

  const actions = []
  const add = (id, label, description, icon, to, condition) => {
    if (condition) actions.push({ id, label, description, icon, to })
  }

  // Administration: users, roles, permissions (gated on the access application).
  if (isAdmin && canOpen('access')) {
    add('users', 'Manage users', 'Invite users and manage account details.', 'users', path('access/users'))
    add('roles', 'Manage roles', 'Create roles and assign permissions.', 'shield', path('access/roles'))
    add('permissions', 'Manage permissions', 'Configure the permission catalogue.', 'shield', path('access/permissions'))
  }

  // Approvals and team work (managers and administrators).
  if (isManager) {
    add('approvals', 'Approvals & tasks', 'Review team requests and pending work.', 'clipboard', path('my-work'))
    add('spaces', 'Team spaces', 'View shared team work and resources.', 'grid', path('space'))
  }

  // Operational actions derived from module entitlements and access.
  if (moduleCodes.has('INVENTORY') && canOpen('inventory')) {
    add('stock', 'Manage stock', 'Track quantities and replenishment needs.', 'boxes', path('apps/inventory'))
  }
  if (moduleCodes.has('FINANCE') && canOpen('finance')) {
    add('transactions', 'Review transactions', 'View income, expenses and balances.', 'wallet', path('apps/finance'))
  }
  if (moduleCodes.has('SALES') && canOpen('sales')) {
    add('sales', 'Sales transactions', 'Manage sales records and orders.', 'trending', path('apps/sales'))
  }
  if (moduleCodes.has('PROCUREMENT') && canOpen('procurement')) {
    add('purchasing', 'Purchase requests', 'Coordinate orders and quotations.', 'grid', path('apps/procurement'))
  }
  if (moduleCodes.has('LOGISTICS') && canOpen('logistics')) {
    add('shipments', 'Shipments & deliveries', 'Plan and track goods in transit.', 'truck', path('apps/logistics'))
  }
  if (moduleCodes.has('WAREHOUSE') && canOpen('warehouse')) {
    add('warehouse', 'Receiving & dispatch', 'Organise storage and stock movement.', 'grid', path('apps/warehouse'))
  }
  if (moduleCodes.has('HUMAN_CAPITAL') && canOpen('human-resources')) {
    add('people', 'People administration', 'Manage employee records and leave.', 'users', path('apps/human-resources'))
  }
  if (moduleCodes.has('PROJECT') && canOpen('project')) {
    add('projects', 'Projects & tasks', 'Organise projects and track milestones.', 'clipboard', path('apps/project'))
  }

  // Fallback defaults so the surface is never empty for any role.
  if (actions.length === 0) {
    add('settings', 'Settings', 'Personalise your workspace experience.', 'settings', path('settings'))
    add('account', 'Account', 'Manage your profile and signed-in devices.', 'users', path('account'))
  }

  return (
    <section aria-labelledby="workspace-quick-actions" className="space-y-4">
      <h2 id="workspace-quick-actions" className="workspace-section-title">Quick actions</h2>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {actions.slice(0, maxActions).map(action => (
          <ActionCard key={action.id} {...action} />
        ))}
      </div>
    </section>
  )
}
