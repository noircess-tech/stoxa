import { Link } from 'react-router-dom'
import { LayoutGrid, Users, Building2, Store, Boxes, ShieldCheck, KeyRound, ShieldAlert, Shield } from 'lucide-react'
import AccessHeader from '../components/layout/AccessHeader.jsx'
import ApplicationsGrid from '../components/shared/ApplicationsGrid.jsx'
import UserDirectory from '../components/shared/UserDirectory.jsx'
import { useUsers } from '../hooks/useUsers.js'

const statCards = [
  { label: 'Users', value: '--', description: 'People with organisation access', icon: Users, to: 'users' },
  { label: 'Roles', value: '--', description: 'Reusable permission sets', icon: ShieldCheck, to: 'roles' },
  { label: 'Departments', value: '--', description: 'Teams and reporting groups', icon: Building2, to: 'departments' },
  { label: 'Modules', value: '--', description: 'Assigned across organisation', icon: Boxes, to: 'modules' },
]

export default function AccessOverview({ basePath = '' }) {
  const users = useUsers()
  const loading = users.loading && !users.data
  const error = !users.data && users.error
  const retry = () => users.refresh()

  const userCount = loading ? '--' : users.items?.length ?? 0
  const roleCount = '--'
  const deptCount = '--'
  const moduleCount = '--'

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Access overview"
        description="Manage who can access your organisation, what they can do, and where they can work."
      />

      {loading && !users.data ? (
        <div className="access-empty-state">
          <Shield size={40} className="access-empty-icon" aria-hidden="true" />
          <h3 className="access-empty-title">Loading access data</h3>
          <p className="access-empty-description">Please wait while we load your organisation's access information.</p>
          <button onClick={retry} className="access-action-btn access-action-btn is-primary">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1 4v6a4 4 0 0 0 4 4h6M23 20v-6a4 4 0 0 0-4-4h-6" /></svg>
            <span>Refresh</span>
          </button>
        </div>
      ) : (
        <>
          {/* Summary statistic cards */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat, i) => {
              const value = i === 0 ? userCount : i === 1 ? roleCount : i === 2 ? deptCount : moduleCount
              return (
                <Link key={stat.label} to={`${basePath}/${stat.to}`} className="access-stat-card group">
                  <div className="access-stat-icon">
                    <stat.icon size={20} />
                  </div>
                  <div>
                    <p className="access-stat-label">{stat.label}</p>
                    <p className="access-stat-value">{value}</p>
                    <p className="access-stat-description">{stat.description}</p>
                  </div>
                </Link>
              )
            })}
          </div>

          {/* Applications grid - replaces Quick Actions */}
          <ApplicationsGrid basePath={basePath} />

          {/* User directory */}
          <UserDirectory users={loading ? [] : users.items} basePath={basePath} />

          {!loading && !error && users.items.length === 0 && (
            <div className="access-empty-state">
              <Users size={40} className="access-empty-icon" aria-hidden="true" />
              <h3 className="access-empty-title">No users yet</h3>
              <p className="access-empty-description">When you invite users, they will appear in the directory above.</p>
              <Link to={`${basePath}/users/add`} className="access-action-btn access-action-btn is-primary">
                <Users size={16} aria-hidden="true" />
                <span>Invite first user</span>
              </Link>
            </div>
          )}
        </>
      )}
    </div>
  )
}
