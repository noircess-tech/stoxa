import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import { useRoles } from '../../hooks/useRoles.js'
import { getRole, updateRole, deleteRole } from '../../services/roleService.js'
import { useAccessResource } from '../../hooks/useAccessResource.js'

export default function RoleDetailsPage() {
  const { roleId } = useParams()
  const { state } = useAuth()
  const { orgId } = useRoles()
  const { data, loading, error, refresh } = useAccessResource(({ signal }) => getRole(orgId, roleId, { signal }), [orgId, roleId])
  const role = data?.role || data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState({ name:'', description:'', scopeType:'ORGANISATION', status:'ACTIVE' })
  function startEdit() { if (!role) return; setForm({ name: role.name||'', description: role.description||'', scopeType: role.scopeType||'ORGANISATION', status: role.status||'ACTIVE' }); setEditing(true) }
  const setField = (name,value) => setForm(v=>({...v,[name]:value}))

  async function save() {
    if (!state?.csrfToken) { setActionError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setActionError('')
    try { await updateRole(orgId, role.id || roleId, form, { csrfToken: state.csrfToken }); setEditing(false); refresh() }
    catch (err) { setActionError(err.message || 'Could not save role.') } finally { setBusy(false) }
  }
  async function doDelete() {
    if (!state?.csrfToken) { setActionError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setActionError('')
    try { await deleteRole(orgId, role.id || roleId, { csrfToken: state.csrfToken }); window.history.back() }
    catch (err) { setActionError(err.message || 'Could not remove role.') } finally { setBusy(false); setConfirmDelete(false) }
  }

  return (
    <div className="space-y-6">
      <AccessHeader title={role?.name || 'Role'} description={role?.description || 'Role details and permissions.'} action={<Link to=".." className="text-sm font-medium text-heading">Back to roles</Link>} />
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && !role} emptyTitle="Role not found" emptyDescription="This role record is not available." />
      <ErrorMessage>{actionError}</ErrorMessage>
      {role && <div className="workspace-frame rounded-panel p-5 space-y-5">
        {!editing ? <>
          <dl className="grid gap-4 sm:grid-cols-2">
            <div><dt className="text-xs text-body">Scope</dt><dd className="mt-1 text-sm font-medium text-heading">{role.scopeType || '?'}</dd></div>
            <div><dt className="text-xs text-body">Status</dt><dd className="mt-1 text-sm font-medium text-heading">{role.status || 'Active'}</dd></div>
            <div><dt className="text-xs text-body">Permissions</dt><dd className="mt-1 text-sm font-medium text-heading">{Array.isArray(role.permissions) ? role.permissions.length : '?'}</dd></div>
          </dl>
          {Array.isArray(role.permissions) && role.permissions.length > 0 && <div>
            <h2 className="text-sm font-semibold text-heading">Assigned permissions</h2>
            <ul className="mt-2 grid gap-2 sm:grid-cols-2">{role.permissions.map(p => <li key={p.id || p.code || p} className="rounded-control bg-surface px-3 py-2 text-sm text-body break-words">{p.name || p.code || p}</li>)}</ul>
          </div>}
          <div className="flex flex-wrap gap-3">
            <Button variant="outline" onClick={startEdit} disabled={!state?.csrfToken}>Edit role</Button>
            <Button variant="outline" to={`../../permissions/assign?roleId=${encodeURIComponent(role?.id || roleId || '')}`}>Manage permissions</Button>
            <Button variant="outline" onClick={() => setConfirmDelete(true)} disabled={!state?.csrfToken}>Remove role</Button>
          </div>
        </> : <div className="space-y-4 max-w-2xl">
          <Input label="Role name" value={form.name} onChange={e=>setField('name', e.target.value)} />
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Description</span><textarea value={form.description} onChange={e=>setField('description',e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Scope</span><select value={form.scopeType} onChange={e=>setField('scopeType',e.target.value)} className="stoxa-input"><option value="ORGANISATION">Organisation</option><option value="BUSINESS_UNIT">Business unit</option><option value="DEPARTMENT">Department</option><option value="SELF">Self</option></select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Status</span><select value={form.status} onChange={e=>setField('status',e.target.value)} className="stoxa-input"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
          <div className="flex flex-wrap gap-3"><Button onClick={save} disabled={busy}>{busy ? 'Saving...' : 'Save changes'}</Button><Button variant="outline" onClick={()=>setEditing(false)} disabled={busy}>Cancel</Button></div>
        </div>}
      </div>}
      <AccessConfirmDialog open={confirmDelete} title="Remove role" description="Remove this role if it is no longer needed. Users assigned to it may lose access granted by it." confirmLabel="Remove role" onConfirm={doDelete} onClose={()=>setConfirmDelete(false)} busy={busy} />
    </div>
  )
}
