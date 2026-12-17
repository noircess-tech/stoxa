import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useUsers } from '../../hooks/useUsers.js'
import { createDepartment } from '../../services/departmentService.js'
import { emptyDepartment, validateDepartment } from '../../schemas/departmentSchemas.js'

const steps = [
  { id: 'details', label: 'Department details', description: 'Name and description.' },
  { id: 'structure', label: 'Hierarchy & placement', description: 'Parent and business unit association.' },
  { id: 'leadership', label: 'Leadership', description: 'Assign a manager.' },
  { id: 'review', label: 'Review & create', description: 'Confirm department setup.' },
]

export default function CreateDepartmentPage() {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId, items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const { items: users } = useUsers()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState({ ...emptyDepartment, status: 'ACTIVE' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const setField = (name, value) => setValues(v => ({ ...v, [name]: value }))

  function next() {
    setSubmitError('')
    if (step === 0) { const e = validateDepartment(values); setErrors(e); if (Object.keys(e).length) return }
    if (step < steps.length - 1) return setStep(step + 1)
    return submit()
  }

  async function submit() {
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setSubmitError('')
    try { await createDepartment(orgId, values, { csrfToken: state.csrfToken }); navigate('..') }
    catch (err) { setSubmitError(err.message || 'Could not create department.') } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <AccessHeader title="Create department" description="Create a department to structure teams and reporting lines." />
      <AccessWizard title="Department creation wizard" description="Set up the department, hierarchy, and leadership." steps={steps} step={step} onStepChange={setStep}
        onBack={() => step === 0 ? navigate('..') : setStep(step - 1)} onContinue={next} continueLabel={step === steps.length - 1 ? 'Create department' : 'Continue'} busy={busy} final={step === steps.length - 1}>
        {step === 0 && <div className="grid gap-4 max-w-2xl">
          <Input label="Department name" value={values.name} onChange={e => setField('name', e.target.value)} error={errors.name} placeholder="e.g. Finance" />
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Description</span><textarea value={values.description} onChange={e => setField('description', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" /></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Status</span><select value={values.status} onChange={e=>setField('status',e.target.value)} className="stoxa-input"><option value="ACTIVE">Active</option><option value="INACTIVE">Inactive</option></select></label>
        </div>}
        {step === 1 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Parent department (optional)</span><select value={values.parentDepartmentId} onChange={e=>setField('parentDepartmentId',e.target.value)} className="stoxa-input"><option value="">No parent department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Business unit association (optional)</span><select value={values.businessUnitId || ''} onChange={e=>setField('businessUnitId',e.target.value)} className="stoxa-input"><option value="">No business unit</option>{businessUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        </div>}
        {step === 2 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Department manager (optional)</span><select value={values.managerUserId} onChange={e=>setField('managerUserId',e.target.value)} className="stoxa-input"><option value="">Select a manager</option>{users.map(u => { const id=u.id||u.userId; const name=[u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email||id; return <option key={id} value={id}>{name}</option> })}</select></label>
          <p className="text-sm text-body">Leadership can also be assigned later from the department details page.</p>
        </div>}
        {step === 3 && <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Name</p><p className="mt-1 text-sm font-semibold text-heading">{values.name || '?'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Status</p><p className="mt-1 text-sm font-semibold text-heading">{values.status}</p></div>
          <div className="rounded-panel bg-surface/40 p-4 sm:col-span-2"><p className="text-xs text-body">Description</p><p className="mt-1 text-sm text-heading">{values.description || 'No description'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Parent department</p><p className="mt-1 text-sm font-semibold text-heading">{departments.find(d=>d.id===values.parentDepartmentId)?.name || 'None'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Manager</p><p className="mt-1 text-sm font-semibold text-heading">{(() => { const u=users.find(x=>(x.id||x.userId)===values.managerUserId); return u ? ([u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email) : 'Not assigned' })()}</p></div>
        </div>}
        <ErrorMessage>{submitError}</ErrorMessage>
      </AccessWizard>
    </div>
  )
}
