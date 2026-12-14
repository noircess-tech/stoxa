import { Link } from 'react-router-dom'
import { Users, ShieldCheck, KeyRound } from 'lucide-react'
import AccessHeader from '../components/layout/AccessHeader.jsx'
import AccessSummaryCard from '../components/shared/AccessSummaryCard.jsx'
import AccessPageState from '../components/shared/AccessPageState.jsx'
import { useUsers } from '../hooks/useUsers.js'
import { useRoles } from '../hooks/useRoles.js'
import { useDepartments } from '../hooks/useDepartments.js'
import { useBusinessUnits } from '../hooks/useBusinessUnits.js'
import { useModuleAssignments } from '../hooks/useModuleAssignments.js'

export default function AccessOverview() {
  const users = useUsers()
  const roles = useRoles()
  const departments = useDepartments()
  const units = useBusinessUnits()
  const modules = useModuleAssignments()
  const loading = [users, roles, departments, units, modules].some(r => r.loading)
  const error = [users, roles, departments, units, modules].find(r => r.error)?.error
  const retry = () => [users, roles, departments, units, modules].forEach(r => r.refresh())

  const shortcuts = [
    { to: 'users', label: 'Users', icon: Users },
    { to: 'roles', label: 'Roles', icon: ShieldCheck },
    { to: 'permissions', label: 'Permissions', icon: KeyRound },
  ]

  return (
    <div className="space-y-6">
      <AccessHeader title="Access overview" description="Manage who can access your organisation, what they can do, and where they can work." />
      <AccessPageState loading={loading && !users.data} error={!users.data && error} onRetry={retry} />

      <section className="workspace-frame rounded-panel p-4">
        <h2 className="text-sm font-semibold text-heading">Quick actions</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Link to="users/add" className="rounded-control border border-accent/10 bg-surface/40 px-3 py-3 text-sm font-medium text-heading hover:bg-panel/40">Add user</Link>
          <Link to="roles/create" className="rounded-control border border-accent/10 bg-surface/40 px-3 py-3 text-sm font-medium text-heading hover:bg-panel/40">Create role</Link>
          <Link to="permissions/assign" className="rounded-control border border-accent/10 bg-surface/40 px-3 py-3 text-sm font-medium text-heading hover:bg-panel/40">Assign permissions</Link>
          <Link to="modules/assign" className="rounded-control border border-accent/10 bg-surface/40 px-3 py-3 text-sm font-medium text-heading hover:bg-panel/40">Assign module</Link>
        </div>
      </section>

      <div className="grid grid-cols-3 gap-3 md:hidden">
        {shortcuts.map(({ to, label, icon: Icon }) => (
          <Link key={to} to={to} className="workspace-frame flex min-h-24 flex-col items-center justify-center gap-2 rounded-panel px-3 py-4 text-center">
            <span className="grid size-11 place-items-center rounded-2xl bg-surface text-heading"><Icon size={20} /></span>
            <span className="text-xs font-medium text-heading">{label}</span>
          </Link>
        ))}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <AccessSummaryCard title="Users" value={loading ? '?' : users.items.length} description="People with organisation access." to="users" />
        <AccessSummaryCard title="Roles" value={loading ? '?' : roles.items.length} description="Reusable permission sets." to="roles" />
        <AccessSummaryCard title="Departments" value={loading ? '?' : departments.items.length} description="Teams and reporting groups." to="departments" />
        <AccessSummaryCard title="Business units" value={loading ? '?' : units.items.length} description="Branches or operating units." to="business-units" />
        <AccessSummaryCard title="Module assignments" value={loading ? '?' : modules.items.length} description="Modules assigned across the organisation." to="modules" />
      </div>

      <section className="workspace-frame rounded-panel p-5">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-heading">Role summaries</h2>
            <p className="mt-1 text-sm text-body">A quick view of roles and how many permissions they have.</p>
          </div>
          <Link to="roles" className="text-sm font-medium text-heading">View all</Link>
        </div>
        {loading && !roles.data ? <p className="mt-4 text-sm text-body">Loading roles...</p> : roles.items.length === 0 ? (
          <p className="mt-4 text-sm text-body">No roles created yet. When roles are created, their summaries will appear here.</p>
        ) : (
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {roles.items.slice(0, 4).map(role => {
              const id = role.id || role.roleId
              const count = Array.isArray(role.permissions) ? role.permissions.length : role.permissionCount
              return (
                <Link key={id || role.name} to={id ? `roles/${encodeURIComponent(id)}` : 'roles'} className="rounded-control border border-accent/10 bg-surface/40 p-4 hover:bg-panel/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-heading truncate">{role.name || 'Role'}</p>
                      <p className="mt-1 text-xs text-body line-clamp-2">{role.description || 'No description'}</p>
                    </div>
                    <span className="shrink-0 rounded-full bg-surface px-2.5 py-1 text-xs font-medium text-body">{count ?? '?'} perms</span>
                  </div>
                  <p className="mt-3 text-xs text-body">Scope: {role.scopeType || 'Not set'}</p>
                </Link>
              )
            })}
          </div>
        )}
      </section>

      {!loading && !error && [users, roles, departments, units, modules].every(r => r.items.length === 0) && (
        <div className="workspace-frame rounded-panel p-5">
          <h2 className="text-base font-semibold text-heading">No access records yet</h2>
          <p className="mt-2 text-sm text-body">When you create users, roles, departments, business units, or module assignments, they will appear here.</p>
        </div>
      )}
    </div>
  )
}
