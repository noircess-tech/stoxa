import { Link } from 'react-router-dom'
import { Users, ShieldAlert, Clock } from 'lucide-react'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatName } from '../../utils/accessFormatters.js'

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

export default function UserDirectory({ users = [], basePath = '', embedded = false }) {
  const hasUsers = users.length > 0

  const content = !hasUsers ? (
    <div className="access-empty-state">
      <ShieldAlert size={40} className="access-empty-icon" aria-hidden="true" />
      <h3 className="access-empty-title">No users yet</h3>
      <p className="access-empty-description">Invite your first user to get started with organisation access.</p>
      <Link to={`${basePath}/users/add`} className="access-action-btn is-primary">
        <Users size={16} aria-hidden="true" />
        <span>Add user</span>
      </Link>
    </div>
  ) : (
    <>
      <div className="hidden overflow-x-auto rounded-control border border-[var(--workspace-line)] md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-surface">
            <tr>
              <th scope="col" className="px-4 py-3 font-semibold text-heading">User</th>
              <th scope="col" className="px-4 py-3 font-semibold text-heading">Role & department</th>
              <th scope="col" className="px-4 py-3 font-semibold text-heading">Status</th>
              <th scope="col" className="px-4 py-3 font-semibold text-heading">Last active</th>
              <th scope="col" className="px-4 py-3 font-semibold text-heading">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map(user => {
              const status = String(user.status || user.membershipStatus || 'ACTIVE').toUpperCase()
              const Icon = statusIcons[status] || Users
              const displayName = formatName(user)
              return (
                <tr key={user.id || user.email} className="border-t border-[var(--workspace-divider)]">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2.5">
                      <div className="grid size-8 shrink-0 place-items-center rounded-[var(--color-access-radius-md)] bg-[var(--color-access-blue-light)] text-xs font-bold text-[var(--color-access-blue)]">
                        {(displayName || 'U')[0].toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-heading">{displayName}</p>
                        <p className="truncate text-xs text-body">{user.email}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-sm text-heading">{user.role?.name || user.roleName || '—'}</p>
                    <p className="text-xs text-body">{user.department?.name || user.departmentName || '—'}</p>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`access-badge ${statusVariant[status] || 'access-badge-inactive'}`}>
                      <Icon size={12} aria-hidden="true" />
                      {accessStatuses[status] || status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-body">
                    <p className="text-sm text-heading">
                      {user.lastSeenAt ? new Date(user.lastSeenAt).toLocaleDateString() : '—'}
                    </p>
                    <p className="text-xs text-body">
                      {user.lastSeenAt
                        ? new Date(user.lastSeenAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                        : 'Never'}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      to={`${basePath}/users/${encodeURIComponent(user.id || user.email)}`}
                      className="text-sm font-medium text-heading hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      View
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="space-y-2 md:hidden">
        {users.map(user => {
          const status = String(user.status || user.membershipStatus || 'ACTIVE').toUpperCase()
          const Icon = statusIcons[status] || Users
          const displayName = formatName(user)
          return (
            <Link
              key={user.id || user.email}
              to={`${basePath}/users/${encodeURIComponent(user.id || user.email)}`}
              className="access-user-card"
            >
              <div className="grid size-11 shrink-0 place-items-center rounded-[var(--color-access-radius-lg)] bg-[var(--color-access-blue-light)] text-base font-bold text-[var(--color-access-blue)]">
                {(displayName || 'U')[0].toUpperCase()}
              </div>
              <div className="min-w-0 flex-1">
                <p className="access-user-name truncate">{displayName}</p>
                <p className="access-user-email truncate">{user.email}</p>
                <p className="access-user-meta">
                  {user.role?.name || user.roleName || '—'} · {user.department?.name || user.departmentName || '—'}
                </p>
              </div>
              <span className={`access-badge ${statusVariant[status] || 'access-badge-inactive'}`}>
                <Icon size={12} aria-hidden="true" />
                {accessStatuses[status] || status}
              </span>
            </Link>
          )
        })}
      </div>
    </>
  )

  if (embedded) return content

  return (
    <section className="access-section space-y-4">
      <div className="access-section-header">
        <div>
          <h2 className="access-section-title">User directory</h2>
          <p className="access-section-description">{users.length} people with organisation access.</p>
        </div>
        <Link to={`${basePath}/users/add`} className="access-action-btn is-primary">
          <Users size={16} aria-hidden="true" />
          <span>Add user</span>
        </Link>
      </div>
      <div className="access-section-body">{content}</div>
    </section>
  )
}
