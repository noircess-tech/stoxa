import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import Input from '../../../../components/ui/Input.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessConfirmDialog from '../../components/shared/AccessConfirmDialog.jsx'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { getBusinessUnit, updateBusinessUnit, deleteBusinessUnit } from '../../services/businessUnitService.js'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useUsers } from '../../hooks/useUsers.js'

export default function BusinessUnitDetailsPage() {
  const { businessUnitId } = useParams(); const { state } = useAuth(); const { orgId } = useBusinessUnits()
  const { items: departments } = useDepartments(); const { items: users } = useUsers()
  const { data, loading, error, refresh } = useAccessResource(({signal})=>getBusinessUnit(orgId,businessUnitId,{signal}),[orgId,businessUnitId])
  const item = data?.businessUnit || data
  const [editing, setEditing] = useState(false); const [busy,setBusy]=useState(false); const [actionError,setActionError]=useState(''); const [confirmDelete,setConfirmDelete]=useState(false)
  const [form,setForm]=useState({ name:'', description:'', type:'BRANCH', departmentId:'', managerUserId:'', status:'ACTIVE' })
  function startEdit(){ if(!item) return; setForm({ name:item.name||'', description:item.description||'', type:item.type||'BRANCH', departmentId:item.departmentId||'', managerUserId:item.managerUserId||item.manager?.id||'', status:item.status||'ACTIVE' }); setEditing(true) }
  const setField=(name,value)=>setForm(v=>({...v,[name]:value}))
  async function save(){ if(!state?.csrfToken){setActionError('Your session could not be verified. Refresh and try again.'); return} setBusy(true); setActionError(''); try{ await updateBusinessUnit(orgId,item.id||businessUnitId,form,{csrfToken:state.csrfToken}); setEditing(false); refresh()} catch(err){setActionError(err.message||'Could not save business unit.')} finally{setBusy(false)} }
  async function doDelete(){ if(!state?.csrfToken){setActionError('Your session could not be verified. Refresh and try again.'); return} setBusy(true); setActionError(''); try{ await deleteBusinessUnit(orgId,item.id||businessUnitId,{csrfToken:state.csrfToken}); window.history.back()} catch(err){setActionError(err.message||'Could not remove business unit.')} finally{setBusy(false); setConfirmDelete(false)} }

  return <div className="space-y-6">
    <AccessHeader title={item?.name||'Business unit'} description={item?.description||'Business unit details.'} action={<Link to=".." className="text-sm font-medium text-heading">Back to business units</Link>} />
    <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && !item} emptyTitle="Business unit not found" emptyDescription="This business unit record is not available." />
    <ErrorMessage>{actionError}</ErrorMessage>
    {item && <div className="workspace-frame rounded-panel p-5 space-y-5">
      {!editing ? <>
        <dl className="grid gap-4 sm:grid-cols-2">
          <div><dt className="text-xs text-body">Type</dt><dd className="mt-1 text-sm font-medium text-heading">{item.type||'?'}</dd></div>
          <div><dt className="text-xs text-body">Manager</dt><dd className="mt-1 text-sm font-medium text-heading">{item.manager?.name||item.managerName||'?'}</dd></div>
          <div><dt className="text-xs text-body">Status</dt><dd className="mt-1 text-sm font-medium text-heading">{item.status||'Active'}</dd></div>
          <div><dt className="text-xs text-body">Department</dt><dd className="mt-1 text-sm font-medium text-heading">{item.department?.name||item.departmentName||'?'}</dd></div>
        </dl>
        <div className="flex flex-wrap gap-3"><Button variant="outline" onClick={startEdit} disabled={!state?.csrfToken}>Edit business unit</Button><Button variant="outline" onClick={()=>setConfirmDelete(true)} disabled={!state?.csrfToken}>Remove business unit</Button></div>
      </> : <div className="space-y-4 max-w-2xl">
        <Input label="Business unit name" value={form.name} onChange={e=>setField('name',e.target.value)} />
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Type</span><select value={form.type} onChange={e=>setField('type',e.target.value)} className="stoxa-input">{['BRANCH','STORE','OFFICE','WAREHOUSE','UNIT'].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Description</span><textarea value={form.description} onChange={e=>setField('description',e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" /></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Department</span><select value={form.departmentId} onChange={e=>setField('departmentId',e.target.value)} className="stoxa-input"><option value="">No department</option>{departments.map(d=><option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Manager</span><select value={form.managerUserId} onChange={e=>setField('managerUserId',e.target.value)} className="stoxa-input"><option value="">No manager</option>{users.map(u=>{const id=u.id||u.userId; const name=[u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email||id; return <option key={id} value={id}>{name}</option>})}</select></label>
        <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Status</span><select value={form.status} onChange={e=>setField('status',e.target.value)} className="stoxa-input"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
        <div className="flex flex-wrap gap-3"><Button onClick={save} disabled={busy}>{busy?'Saving...':'Save changes'}</Button><Button variant="outline" onClick={()=>setEditing(false)} disabled={busy}>Cancel</Button></div>
      </div>}
    </div>}
    <AccessConfirmDialog open={confirmDelete} title="Remove business unit" description="Remove this business unit if it is no longer needed." confirmLabel="Remove business unit" onConfirm={doDelete} onClose={()=>setConfirmDelete(false)} busy={busy} />
  </div>
}
