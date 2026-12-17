import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useUsers } from '../../hooks/useUsers.js'
import { createBusinessUnit } from '../../services/businessUnitService.js'
import { emptyBusinessUnit, validateBusinessUnit } from '../../schemas/businessUnitSchemas.js'

const steps = [
  { id: 'details', label: 'Unit details', description: 'Name, type, and description.' },
  { id: 'structure', label: 'Association', description: 'Link to department or operate independently.' },
  { id: 'leadership', label: 'Leadership', description: 'Assign a manager.' },
  { id: 'review', label: 'Review & create', description: 'Confirm business unit setup.' },
]

export default function CreateBusinessUnitPage() {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useBusinessUnits()
  const { items: departments } = useDepartments()
  const { items: users } = useUsers()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState({ ...emptyBusinessUnit, status: 'ACTIVE' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const setField = (name, value) => setValues(v => ({ ...v, [name]: value }))

  function next() {
    setSubmitError('')
    if (step === 0) { const e = validateBusinessUnit(values); setErrors(e); if (Object.keys(e).length) return }
    if (step < steps.length - 1) return setStep(step + 1)
    return submit()
  }

  async function submit() {
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setSubmitError('')
    try { await createBusinessUnit(orgId, values, { csrfToken: state.csrfToken }); navigate('..') }
    catch (err) { setSubmitError(err.message || 'Could not create business unit.') } finally { setBusy(false) }
  }

  return (
    <div className="space-y-6">
      <AccessHeader title="Create business unit" description="Set up a branch or operating unit for the organisation." />
      <AccessWizard title="Business unit wizard" description="Define the unit, associations, and leadership." steps={steps} step={step} onStepChange={setStep}
        onBack={() => step === 0 ? navigate('..') : setStep(step - 1)} onContinue={next} continueLabel={step === steps.length - 1 ? 'Create business unit' : 'Continue'} busy={busy} final={step === steps.length - 1}>
        {step === 0 && <div className="grid gap-4 max-w-2xl">
          <Input label="Business unit name" value={values.name} onChange={e => setField('name', e.target.value)} error={errors.name} placeholder="e.g. Lagos Branch" />
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Type</span><select value={values.type} onChange={e=>setField('type',e.target.value)} className="stoxa-input">{['BRANCH','STORE','OFFICE','WAREHOUSE','UNIT'].map(v=><option key={v} value={v}>{v}</option>)}</select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Description</span><textarea value={values.description} onChange={e=>setField('description',e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" /></label>
        </div>}
        {step === 1 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Department association (optional)</span><select value={values.departmentId || ''} onChange={e=>setField('departmentId',e.target.value)} className="stoxa-input"><option value="">Independent / no department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <p className="text-sm text-body">A business unit can be independent or associated with a department based on your organisation structure.</p>
        </div>}
        {step === 2 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Manager (optional)</span><select value={values.managerUserId} onChange={e=>setField('managerUserId',e.target.value)} className="stoxa-input"><option value="">Select a manager</option>{users.map(u => { const id=u.id||u.userId; const name=[u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email||id; return <option key={id} value={id}>{name}</option> })}</select></label>
        </div>}
        {step === 3 && <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Name</p><p className="mt-1 text-sm font-semibold text-heading">{values.name||'?'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Type</p><p className="mt-1 text-sm font-semibold text-heading">{values.type}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Department</p><p className="mt-1 text-sm font-semibold text-heading">{departments.find(d=>d.id===values.departmentId)?.name || 'Independent'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Manager</p><p className="mt-1 text-sm font-semibold text-heading">{(() => { const u=users.find(x=>(x.id||x.userId)===values.managerUserId); return u ? ([u.firstName,u.lastName].filter(Boolean).join(' ')||u.name||u.email) : 'Not assigned' })()}</p></div>
        </div>}
        <ErrorMessage>{submitError}</ErrorMessage>
      </AccessWizard>
    </div>
  )
}
