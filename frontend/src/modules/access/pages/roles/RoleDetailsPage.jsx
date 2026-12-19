import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useUsers } from '../../hooks/useUsers.js'
import { deleteRole, getRole, updateRole } from '../../services/roleService.js'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatName, titleCase } from '../../utils/accessFormatters.js'

export default function RoleDetailsPage({ basePath = '' }) {
  const { roleId } = useParams()
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useRoles()
  const { items: users } = useUsers()
  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => getRole(orgId, roleId, { signal }),
    [orgId, roleId]
  )
  const role = data?.role || data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState({
    name: '',
    description: '',
    scopeType: 'ORGANISATION',
    status: 'ACTIVE',
  })

  const listPath = basePath ? `${basePath}/roles` : '..'
  const assignPermissionsPath = basePath
    ? `${basePath}/permissions/assign?roleId=${encodeURIComponent(role?.id || roleId || '')}`
    : `../../permissions/assign?roleId=${encodeURIComponent(role?.id || roleId || '')}`

  function startEdit() {
    if (!role) return
    setForm({
      name: role.name || '',
      description: role.description || '',
      scopeType: role.scopeType || 'ORGANISATION',
      status: role.status || 'ACTIVE',
    })
    setEditing(true)
  }

  const setField = (name, value) => setForm(v => ({ ...v, [name]: value }))

  async function save() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await updateRole(orgId, role.id || roleId, form, { csrfToken: state.csrfToken })
      setEditing(false)
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not save role.')
    } finally {
      setBusy(false)
    }
  }

  async function doDelete() {
    if (!state?.csrfToken) {
      setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusy(true)
    setActionError('')
    try {
      await deleteRole(orgId, role.id || roleId, { csrfToken: state.csrfToken })
      navigate(listPath)
    } catch (err) {
      setActionError(err.message || 'Could not remove role.')
    } finally {
      setBusy(false)
      setConfirmDelete(false)
    }
  }

  const assignedUsers = Array.isArray(role?.assignedUsers)
    ? role.assignedUsers
    : users.filter(u => (u.roleId || u.role?.id) === (role?.id || roleId) || (Array.isArray(u.roleIds) && u.roleIds.includes(role?.id || roleId)))
  const permissions = Array.isArray(role?.permissions) ? role.permissions : []
  const statusKey = String(role?.status || 'ACTIVE').toUpperCase()

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Roles', to: listPath },
          { label: role?.name || 'Role details' },
        ]}
        title={role?.name || 'Role'}
        description={role?.description || 'Role definition, permission assignments, and active members.'}
        action={
          !editing && role ? (
            <Button onClick={startEdit} disabled={!state?.csrfToken}>
              Edit role
            </Button>
          ) : (
            <Button variant="outline" to={listPath}>
              All roles
            </Button>
          )
        }
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && !role}
        emptyTitle="Role not found"
        emptyDescription="This role record is not available."
      />
      <ErrorMessage>{actionError}</ErrorMessage>

      {role && (
        <>
          <AccessSectionCard
            title={editing ? 'Edit role' : 'Role summary'}
            description={editing ? 'Update role title, scope, or status.' : 'Organisational scope, status, and permission configuration.'}
            actions={
              !editing ? (
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" to={assignPermissionsPath}>
                    Manage permissions
                  </Button>
                  <Button variant="outline" onClick={() => setConfirmDelete(true)} disabled={!state?.csrfToken}>
                    Remove role
                  </Button>
                </div>
              ) : null
            }
          >
            {!editing ? (
              <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <dt className="text-xs text-body">Scope</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{titleCase(role.scopeType)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Status</dt>
                  <dd className="mt-1 text-sm font-medium text-heading">{accessStatuses[statusKey] || role.status || 'Active'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Permissions</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{permissions.length}</dd>
                </div>
                <div>
                  <dt className="text-xs text-body">Assigned users</dt>
                  <dd className="mt-1 text-sm font-medium text-heading tabular-nums">{assignedUsers.length}</dd>
                </div>
              </dl>
            ) : (
              <div className="max-w-2xl space-y-4">
                <Input label="Role name" value={form.name} onChange={e => setField('name', e.target.value)} />
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Description</span>
                  <textarea value={form.description} onChange={e => setField('description', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Scope</span>
                  <select value={form.scopeType} onChange={e => setField('scopeType', e.target.value)} className="stoxa-input">
                    <option value="ORGANISATION">Organisation</option>
                    <option value="BUSINESS_UNIT">Business unit</option>
                    <option value="DEPARTMENT">Department</option>
                    <option value="SELF">Self</option>
                  </select>
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-sm font-medium text-heading">Status</span>
                  <select value={form.status} onChange={e => setField('status', e.target.value)} className="stoxa-input">
                    <option value="ACTIVE">Active</option>
                    <option value="INACTIVE">Inactive</option>
                  </select>
                </label>
                <div className="flex flex-wrap gap-3">
                  <Button onClick={save} disabled={busy}>
                    {busy ? 'Saving...' : 'Save changes'}
                  </Button>
                  <Button variant="outline" onClick={() => setEditing(false)} disabled={busy}>
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </AccessSectionCard>

          {!editing && (
            <div className="grid gap-6 lg:grid-cols-2">
              <AccessSectionCard
                title="Assigned permissions"
                description="STOXA catalogue permissions granted to holders of this role."
              >
                {permissions.length > 0 ? (
                  <ul className="grid gap-2 sm:grid-cols-2">
                    {permissions.map(p => (
                      <li
                        key={p.id || p.code || p}
                        className="break-words rounded-control bg-surface px-3 py-2 text-xs font-medium text-heading"
                      >
                        {p.code || p.name || p}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-body">No permissions assigned yet.</p>
                )}
              </AccessSectionCard>

              <AccessSectionCard
                title="Users with this role"
                description="Members currently assigned this role."
              >
                {assignedUsers.length > 0 ? (
                  <ul className="space-y-2">
                    {assignedUsers.map(member => (
                      <li key={member.id || member.email} className="flex items-center justify-between gap-3 rounded-control border border-[var(--workspace-divider)] px-3.5 py-2.5 text-sm">
                        <div className="min-w-0">
                          <p className="truncate font-medium text-heading">{formatName(member)}</p>
                          <p className="truncate text-xs text-body">{member.email}</p>
                        </div>
                        <Link
                          to={`${basePath ? `${basePath}/users` : '../../users'}/${encodeURIComponent(member.id || member.email)}`}
                          className="shrink-0 text-xs font-medium text-heading hover:text-accent"
                        >
                          View
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-sm text-body">No users are assigned to this role yet.</p>
                )}
              </AccessSectionCard>
            </div>
          )}
        </>
      )}

      <AccessConfirmDialog
        open={confirmDelete}
        title="Remove role"
        description="Remove this role if it is no longer needed. Users assigned to it may lose access granted by it."
        confirmLabel="Remove role"
        onConfirm={doDelete}
        onClose={() => setConfirmDelete(false)}
        busy={busy}
      />
    </div>
  )
}
