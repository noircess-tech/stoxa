import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import { useUsers } from '../../hooks/useUsers.js'
import { getUser, updateUser, updateUserStatus, removeUser } from '../../services/userService.js'
import { formatName, formatDateTime } from '../../utils/accessFormatters.js'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'

export default function UserDetailsPage() {
  const { userId } = useParams()
  const { state } = useAuth()
  const { orgId } = useUsers()
  const { items: roles } = useRoles()
  const { items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const { data, loading, error, refresh } = useAccessResource(({ signal }) => getUser(orgId, userId, { signal }), [orgId, userId])
  const user = data?.user || data
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [editing, setEditing] = useState(false)
  const [confirmRemove, setConfirmRemove] = useState(false)
  const [form, setForm] = useState({ firstName:'', lastName:'', email:'', username:'', roleId:'', departmentId:'', businessUnitId:'' })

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
    setBusy(true); setActionError('')
    try {
      const next = (user.status || user.membershipStatus) === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE'
      await updateUserStatus(orgId, user.id || userId, { status: next }, { csrfToken: state.csrfToken })
      refresh()
    } catch (err) { setActionError(err.message || 'Could not update user.') } finally { setBusy(false) }
  }

  async function save() {
    if (!state?.csrfToken) { setActionError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setActionError('')
    try { await updateUser(orgId, user.id || userId, form, { csrfToken: state.csrfToken }); setEditing(false); refresh() }
    catch (err) { setActionError(err.message || 'Could not save user.') } finally { setBusy(false) }
  }

  async function doRemove() {
    if (!state?.csrfToken) { setActionError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setActionError('')
    try { await removeUser(orgId, user.id || userId, { csrfToken: state.csrfToken }); window.history.back() }
    catch (err) { setActionError(err.message || 'Could not remove user.') } finally { setBusy(false); setConfirmRemove(false) }
  }

  return (
    <div className="space-y-6">
      <AccessHeader title={formatName(user) || 'User'} description={user?.email || 'User access details.'} action={<Link to=".." className="text-sm font-medium text-heading">Back to users</Link>} />
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && !user} emptyTitle="User not found" emptyDescription="This user record is not available." />
      <ErrorMessage>{actionError}</ErrorMessage>
      {user && (
        <div className="workspace-frame rounded-panel p-5 space-y-5">
          {!editing ? (
            <>
              <dl className="grid gap-4 sm:grid-cols-2">
                <div><dt className="text-xs text-body">Email</dt><dd className="mt-1 text-sm font-medium text-heading break-words">{user.email || '?'}</dd></div>
                <div><dt className="text-xs text-body">Username</dt><dd className="mt-1 text-sm font-medium text-heading">{user.username || '?'}</dd></div>
                <div><dt className="text-xs text-body">Role</dt><dd className="mt-1 text-sm font-medium text-heading">{user.role?.name || user.roleName || '?'}</dd></div>
                <div><dt className="text-xs text-body">Status</dt><dd className="mt-1 text-sm font-medium text-heading">{user.status || user.membershipStatus || '?'}</dd></div>
                <div><dt className="text-xs text-body">Department</dt><dd className="mt-1 text-sm font-medium text-heading">{user.department?.name || user.departmentName || '?'}</dd></div>
                <div><dt className="text-xs text-body">Business unit</dt><dd className="mt-1 text-sm font-medium text-heading">{user.businessUnit?.name || user.businessUnitName || '?'}</dd></div>
                <div><dt className="text-xs text-body">Created</dt><dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(user.createdAt)}</dd></div>
              </dl>
              <div className="flex flex-wrap gap-3">
                <Button variant="outline" onClick={startEdit} disabled={!state?.csrfToken}>Edit user</Button>
                <Button variant="outline" onClick={toggleStatus} disabled={busy || !state?.csrfToken}>{busy ? 'Saving...' : ((user.status || user.membershipStatus) === 'SUSPENDED' ? 'Activate user' : 'Suspend user')}</Button>
                <Button variant="outline" onClick={() => setConfirmRemove(true)} disabled={busy || !state?.csrfToken}>Remove access</Button>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2 max-w-3xl">
                <Input label="First name" value={form.firstName} onChange={e => setField('firstName', e.target.value)} />
                <Input label="Last name" value={form.lastName} onChange={e => setField('lastName', e.target.value)} />
                <Input label="Email" type="email" value={form.email} onChange={e => setField('email', e.target.value)} />
                <Input label="Username" value={form.username} onChange={e => setField('username', e.target.value)} />
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Role</span><select value={form.roleId} onChange={e=>setField('roleId',e.target.value)} className="stoxa-input"><option value="">No role</option>{roles.map(r=><option key={r.id||r.roleId} value={r.id||r.roleId}>{r.name}</option>)}</select></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Department</span><select value={form.departmentId} onChange={e=>setField('departmentId',e.target.value)} className="stoxa-input"><option value="">No department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
                <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Business unit</span><select value={form.businessUnitId} onChange={e=>setField('businessUnitId',e.target.value)} className="stoxa-input"><option value="">No business unit</option>{businessUnits.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
              </div>
              <div className="flex flex-wrap gap-3">
                <Button onClick={save} disabled={busy || !state?.csrfToken}>{busy ? 'Saving...' : 'Save changes'}</Button>
                <Button variant="outline" onClick={() => setEditing(false)} disabled={busy}>Cancel</Button>
              </div>
            </div>
          )}
        </div>
      )}
      <AccessConfirmDialog open={confirmRemove} title="Remove user access" description="This will remove the user's access to this organisation. You can only do this if your backend allows it." confirmLabel="Remove access" onConfirm={doRemove} onClose={() => setConfirmRemove(false)} busy={busy} />
    </div>
  )
}
