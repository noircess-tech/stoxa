import { Link } from 'react-router-dom'
import { Users, ShieldAlert, Clock, Building2, Store } from 'lucide-react'
import { accessStatuses } from '../../utils/accessConstants.js'

const statusIcons = {
  ACTIVE: Users,
  INACTIVE: ShieldAlert,
  INVITED: Clock,
  SUSPENDED: ShieldAlert,
  PENDING: Clock,
}

const statusVariant = {
  ACTIVE: 'access-badge-active',
  INACTIVE: 'access-badge-inactive',
  INVITED: 'access-badge-invited',
  SUSPENDED: 'access-badge-danger',
  PENDING: 'access-badge-invited',
}

export default function UserDirectory({ users = [], basePath = '' }) {
  const hasUsers = users.length > 0

  return (
    <section className="access-section space-y-4">
      <div className="access-section-header">
        <div>
          <h2 className="access-section-title">User directory</h2>
          <p className="access-section-description">{users.length} people with organisation access.</p>
        </div>
        <Link to={`${basePath}/users/add`} className="access-action-btn access-action-btn is-primary">
          <Users size={16} aria-hidden="true" />
          <span>Add user</span>
        </Link>
      </div>

      {!hasUsers ? (
        <div className="access-empty-state">
          <ShieldAlert size={40} className="access-empty-icon" aria-hidden="true" />
          <h3 className="access-empty-title">No users yet</h3>
          <p className="access-empty-description">Invite your first user to get started with organisation access.</p>
          <Link to={`${basePath}/users/add`} className="access-action-btn access-action-btn is-primary">
            <Users size={16} aria-hidden="true" />
            <span>Add user</span>
          </Link>
        </div>
      ) : (
        <>
          {/* Desktop: table */}
          <div className="access-desktop-only">
            <table className="access-table">
              <thead>
                <tr>
                  <th>User</th>
                  <th className="w-48">Role / Department</th>
                  <th className="w-32">Status</th>
                  <th className="w-32">Last active</th>
                  <th className="w-40">Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(user => {
                  const status = user.status || 'ACTIVE'
                  const Icon = statusIcons[status] || Users
                  return (
                    <tr key={user.id || user.email}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="size-8 rounded-[var(--color-access-radius-md)] bg-[var(--color-access-blue-light)] text-[var(--color-access-blue)] grid place-items-center font-bold text-xs">
                            {(user.firstName || user.email || 'U')[0].toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[var(--color-access-heading)] truncate">{user.firstName || user.email || 'User'}</p>
                            <p className="text-xs text-[var(--color-access-body)] truncate">{user.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="text-sm text-[var(--color-access-heading)]">{user.roleName || '—'}</p>
                        <p className="text-xs text-[var(--color-access-body)]">{user.departmentName || '—'}</p>
                      </td>
                      <td>
                        <span className={`access-badge ${statusVariant[status] || 'access-badge-inactive'}`}>
                          <Icon size={12} aria-hidden="true" />
                          {accessStatuses[status] || status}
                        </span>
                      </td>
                      <td>
                        <p className="text-sm text-[var(--color-access-heading)]">{user.lastSeenAt ? new Date(user.lastSeenAt).toLocaleDateString() : '—'}</p>
                        <p className="text-xs text-[var(--color-access-body)]">{user.lastSeenAt ? new Date(user.lastSeenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Never'}</p>
                      </td>
                      <td>
                        <Link to={`${basePath}/users/${encodeURIComponent(user.id || user.email)}`} className="access-action-btn access-action-btn">
                          <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /><circle cx="12" cy="8" r="7" /></svg>
                          View
                        </Link>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile: cards */}
          <div className="access-mobile-only space-y-2">
            {users.map(user => {
              const status = user.status || 'ACTIVE'
              const Icon = statusIcons[status] || Users
              return (
                <Link key={user.id || user.email} to={`${basePath}/users/${encodeURIComponent(user.id || user.email)}`} className="access-user-card">
                  <div className="size-12 rounded-[var(--color-access-radius-lg)] bg-[var(--color-access-blue-light)] text-[var(--color-access-blue)] grid place-items-center font-bold text-lg">
                    {(user.firstName || user.email || 'U')[0].toUpperCase()}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="access-user-name">{user.firstName || user.email || 'User'}</p>
                    <p className="access-user-email">{user.email}</p>
                    <p className="access-user-meta">{user.roleName || '—'} • {user.departmentName || '—'}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`access-badge ${statusVariant[status] || 'access-badge-inactive'}`}>
                      <Icon size={12} aria-hidden="true" />
                      {accessStatuses[status] || status}
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </section>
  )
}
