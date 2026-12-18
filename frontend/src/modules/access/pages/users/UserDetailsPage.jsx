import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useUsers } from '../../hooks/useUsers.js'
import { getUser, removeUser, updateUser, updateUserStatus } from '../../services/userService.js'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatDateTime, formatName, listSummary } from '../../utils/accessFormatters.js'

export default function UserDetailsPage({ basePath = '' }) {
  const { userId } = useParams()
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useUsers()
  const { items: roles } = useRoles()
  const { items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => getUser(orgId, userId, { signal }),
    [orgId, userId]
  )
  const user = data?.user || data
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
    username: '',
    roleId: '',
    departmentId: '',
    businessUnitId: '',
  })

  const usersListPath = basePath ? `${basePath}/users` : '..'
  const effectivePermissionsPath = basePath ? `${basePath}/permissions/effective` : '../../permissions/effective'

  function startEdit() {
    if (!user) return
    setForm({
      firstName: user.firstName || '',
      lastName: user.lastName || '',
      email: user.email || '',
      username: user.username || '',
      roleId: user.role?.id || user.roleId || '',
      departmentId: user.department?.id || user.departmentId || '',
      businessUnitId: user.businessUnit?.id || user.businessUnitId || '',
    })
    setEditing(true)
  }

  const setField = (name, value) => setForm(v => ({ ...v, [name]: value }))

  async function toggleStatus() {
    if (!user || !state?.csrfToken) return
    setBusy(true)
    setActionError('')
    try {
      const current = String(user.status || user.membershipStatus || '').toUpperCase()
      const next = current === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED'
      await updateUserStatus(orgId, user.id || userId, { status: next }, { csrfToken: state.csrfToken })
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not update user.')
    } finally {
      setBusy(false)
    }
  }

  async function save() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await updateUser(orgId, user.id || userId, form, { csrfToken: state.csrfToken })
      setEditing(false)
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not save user.')
    } finally {
      setBusy(false)
    }
  }

  async function doRemove() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await removeUser(orgId, user.id || userId, { csrfToken: state.csrfToken })
      navigate(usersListPath)
    } catch (err) {
      setActionError(err.message || 'Could not remove user.')
    } finally {
      setBusy(false)
      setConfirmRemove(false)
    }
  }

  const displayName = user ? formatName(user) : 'User details'
  const currentStatus = String(user?.status || user?.membershipStatus || 'ACTIVE').toUpperCase()

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Users', to: usersListPath },
          { label: displayName },
        ]}
        title={displayName}
        description={user?.email || 'Inspect user profile, organisational assignments, and access roles.'}
        action={
          !editing && user ? (
            <Button onClick={startEdit} disabled={!state?.csrfToken}>
              Edit user
            </Button>
          ) : (
            <Button variant="outline" to={usersListPath}>
              All users
            </Button>
          )
        }
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && !user}
        emptyTitle="User not found"
        emptyDescription="This user record is not available."
      />
      <ErrorMessage>{actionError}</ErrorMessage>

      {user && (
        <AccessSectionCard
          title={editing ? 'Edit user details' : 'Profile & access overview'}
          description={editing ? 'Update account identity, role, department, or business unit.' : 'Member identity, organisational placement, and lifecycle actions.'}
          actions={
            !editing ? (
              <div className="flex flex-wrap gap-2">
                <Button variant="outline" to={effectivePermissionsPath}>
                  Effective permissions
                </Button>
                <Button variant="outline" onClick={toggleStatus} disabled={busy || !state?.csrfToken}>
                  {busy ? 'Saving...' : currentStatus === 'SUSPENDED' ? 'Activate user' : 'Suspend user'}
                </Button>
                <Button variant="outline" onClick={() => setConfirmRemove(true)} disabled={busy || !state?.csrfToken}>
                  Remove access
                </Button>
              </div>
            ) : null
          }
        >
          {!editing ? (
            <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <div>
                <dt className="text-xs text-body">Email</dt>
                <dd className="mt-1 break-words text-sm font-medium text-heading">{user.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-body">Username</dt>
                <dd className="mt-1 text-sm font-medium text-heading">{user.username || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-body">Status</dt>
                <dd className="mt-1 text-sm font-medium text-heading">{accessStatuses[currentStatus] || currentStatus || '—'}</dd>
              </div>
              <div>
                <dt className="text-xs text-body">Assigned role(s)</dt>
                <dd className="mt-1 text-sm font-medium text-heading">
                  {Array.isArray(user.roles) && user.roles.length
                    ? listSummary(user.roles)
                    : user.role?.name || user.roleName || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-body">Department(s)</dt>
                <dd className="mt-1 text-sm font-medium text-heading">
                  {Array.isArray(user.departments) && user.departments.length
                    ? listSummary(user.departments)
                    : user.department?.name || user.departmentName || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-body">Business unit(s)</dt>
                <dd className="mt-1 text-sm font-medium text-heading">
                  {Array.isArray(user.businessUnits) && user.businessUnits.length
                    ? listSummary(user.businessUnits)
                    : user.businessUnit?.name || user.businessUnitName || '—'}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-body">Last active</dt>
                <dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(user.lastSeenAt)}</dd>
              </div>
              <div>
                <dt className="text-xs text-body">Created</dt>
                <dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(user.createdAt)}</dd>
              </div>
            </dl>
          ) : (
            <div className="space-y-5">
              <div className="grid max-w-3xl gap-4 sm:grid-cols-2">
                <Input label="First name" value={form.firstName} onChange={e => setField('firstName', e.target.value)} />
                <Input label="Last name" value={form.lastName} onChange={e => setField('lastName', e.target.value)} />
                <Input label="Email" type="email" value={form.email} onChange={e => setField('email', e.target.value)} />
                <Input label="Username" value={form.username} onChange={e => setField('username', e.target.value)} />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Role</span>
                  <select value={form.roleId} onChange={e => setField('roleId', e.target.value)} className="stoxa-input">
                    <option value="">No role</option>
                    {roles.map(r => (
                      <option key={r.id || r.roleId} value={r.id || r.roleId}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Department</span>
                  <select value={form.departmentId} onChange={e => setField('departmentId', e.target.value)} className="stoxa-input">
                    <option value="">No department</option>
                    {departments.map(d => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Business unit</span>
                  <select value={form.businessUnitId} onChange={e => setField('businessUnitId', e.target.value)} className="stoxa-input">
                    <option value="">No business unit</option>
                    {businessUnits.map(u => (
                      <option key={u.id} value={u.id}>
                        {u.name}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={save} disabled={busy || !state?.csrfToken}>
                  {busy ? 'Saving...' : 'Save changes'}
                </Button>
                <Button variant="outline" onClick={() => setEditing(false)} disabled={busy}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </AccessSectionCard>
      )}

      <AccessConfirmDialog
        open={confirmRemove}
        title="Remove user access"
        description="This will remove the user's access to this organisation."
        confirmLabel="Remove access"
        onConfirm={doRemove}
        onClose={() => setConfirmRemove(false)}
        busy={busy}
      />
    </div>
  )
}
