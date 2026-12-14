import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import { useDepartments } from '../../hooks/useDepartments.js'
import { getDepartment, updateDepartment, deleteDepartment } from '../../services/departmentService.js'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useUsers } from '../../hooks/useUsers.js'

export default function DepartmentDetailsPage() {
  const { departmentId } = useParams()
  const { state } = useAuth()
  const { orgId, items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const { items: users } = useUsers()
  const { data, loading, error, refresh } = useAccessResource(({signal})=>getDepartment(orgId,departmentId,{signal}),[orgId,departmentId])
  const item = data?.department || data
  const [editing, setEditing] = useState(false)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [form, setForm] = useState({ name:'', description:'', parentDepartmentId:'', businessUnitId:'', managerUserId:'', status:'ACTIVE' })
  function startEdit(){ if(!item) return; setForm({ name:item.name||'', description:item.description||'', parentDepartmentId:item.parentDepartmentId||item.parent?.id||'', businessUnitId:item.businessUnitId||'', managerUserId:item.managerUserId||item.manager?.id||'', status:item.status||'ACTIVE' }); setEditing(true) }
  const setField=(name,value)=>setForm(v=>({...v,[name]:value}))
  async function save(){ if(!state?.csrfToken){setActionError('Your session could not be verified. Refresh and try again.'); return} setBusy(true); setActionError(''); try{ await updateDepartment(orgId,item.id||departmentId,form,{csrfToken:state.csrfToken}); setEditing(false); refresh()} catch(err){setActionError(err.message||'Could not save department.')} finally{setBusy(false)} }
  async function doDelete(){ if(!state?.csrfToken){setActionError('Your session could not be verified. Refresh and try again.'); return} setBusy(true); setActionError(''); try{ await deleteDepartment(orgId,item.id||departmentId,{csrfToken:state.csrfToken}); window.history.back()} catch(err){setActionError(err.message||'Could not remove department.')} finally{setBusy(false); setConfirmDelete(false)} }

  return <div className="space-y-6">
    <AccessHeader title={item?.name||'Department'} description={item?.description||'Department details.'} action={<Link to=".." className="text-sm font-medium text-heading">Back to departments</Link>} />
    <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && !item} emptyTitle="Department not found" emptyDescription="This department record is not available." />
    <ErrorMessage>{actionError}</ErrorMessage>
    {item && <div className="workspace-frame rounded-panel p-5 space-y-5">
      {!editing ? <>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-body">Manager</dt><dd className="mt-1 text-sm font-medium text-heading">{item.manager?.name||item.managerName||'?'}</dd></div>
          <div><dt className="text-xs text-body">Parent department</dt><dd className="mt-1 text-sm font-medium text-heading">{item.parent?.name||item.parentDepartmentName||'?'}</dd></div>
          <div><dt className="text-xs text-body">Status</dt><dd className="mt-1 text-sm font-medium text-heading">{item.status||'Active'}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={startEdit} disabled={!state?.csrfToken}>Edit department</Button><Button variant="outline" onClick={()=>setConfirmDelete(true)} disabled={!state?.csrfToken}>Remove department</Button></div>
      </> : <div className="space-y-4 max-w-2xl">
        <Input label="Department name" value={form.name} onChange={e=>setField('name',e.target.value)} />
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Description</span><textarea value={form.description} onChange={e=>setField('description',e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Parent department</span><select value={form.parentDepartmentId} onChange={e=>setField('parentDepartmentId',e.target.value)} className="stoxa-input"><option value="">No parent department</option>{departments.filter(d=>(d.id||d.departmentId)!==(item.id||departmentId)).map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Business unit</span><select value={form.businessUnitId} onChange={e=>setField('businessUnitId',e.target.value)} className="stoxa-input"><option value="">No business unit</option>{businessUnits.map(u=><option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Manager</span><select value={form.managerUserId} onChange={e=>setField('managerUserId',e.target.value)} className="stoxa-input"><option value="">No manager</option>{users.map(u=>{const id=u.id||u.userId; const name=[u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email||id; return <option key={id} value={id}>{name}</option>})}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Status</span><select value={form.status} onChange={e=>setField('status',e.target.value)} className="stoxa-input"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
        <div className="flex flex-wrap gap-3"><Button onClick={save} disabled={busy}>{busy?'Saving...':'Save changes'}</Button><Button variant="outline" onClick={()=>setEditing(false)} disabled={busy}>Cancel</Button></div>
      </div>}
    </div>}
    <AccessConfirmDialog open={confirmDelete} title="Remove department" description="Remove this department if it is no longer needed." confirmLabel="Remove department" onConfirm={doDelete} onClose={()=>setConfirmDelete(false)} busy={busy} />
  </div>
}
