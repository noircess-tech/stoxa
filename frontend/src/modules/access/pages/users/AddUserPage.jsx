import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import { useUsers } from '../../hooks/useUsers.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { inviteUser } from '../../services/userService.js'
import { emptyUserInvite, validateUserInvite } from '../../schemas/userSchemas.js'

const steps = [
  { id: 'personal', label: 'Personal details', description: 'Basic identity information.' },
  { id: 'account', label: 'Account setup', description: 'Email and username for sign-in.' },
  { id: 'org', label: 'Organisational assignment', description: 'Department and business unit.' },
  { id: 'role', label: 'Role assignment', description: 'Assign an initial role.' },
  { id: 'review', label: 'Review & invite', description: 'Confirm and send invitation.' },
]

export default function AddUserPage() {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useUsers()
  const { items: roles } = useRoles()
  const { items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState(emptyUserInvite)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const setField = (name, value) => setValues(v => ({ ...v, [name]: value }))

  function next() {
    setSubmitError('')
    if (step === 0 || step === 1) {
      const e = validateUserInvite(values)
      const relevant = {}
      if (step === 0) { if (e.firstName) relevant.firstName = e.firstName; if (e.lastName) relevant.lastName = e.lastName }
      if (step === 1) { if (e.email) relevant.email = e.email }
      setErrors(prev => ({ ...prev, ...relevant }))
      if (Object.keys(relevant).length) return
    }
    if (step < steps.length - 1) return setStep(step + 1)
    return submit()
  }

  async function submit() {
    const e = validateUserInvite(values)
    setErrors(e)
    if (Object.keys(e).length) { setStep(0); return }
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setSubmitError('')
    try { await inviteUser(orgId, values, { csrfToken: state.csrfToken }); navigate('..') }
    catch (err) { setSubmitError(err.message || 'Could not add user.') } finally { setBusy(false) }
  }

  const roleName = roles.find(r => (r.id || r.roleId) === values.roleId)?.name || 'No role assigned'
  const deptName = departments.find(d => d.id === values.departmentId)?.name || 'No department'
  const buName = businessUnits.find(b => b.id === values.businessUnitId)?.name || 'No business unit'

  return (
    <div className="space-y-6">
      <AccessHeader title="Add user" description="Invite a person to your organisation and configure their initial access." />
      <AccessWizard title="User onboarding wizard" description="Collect details, assign structure, and send an invitation." steps={steps} step={step} onStepChange={setStep}
        onBack={() => step === 0 ? navigate('..') : setStep(step - 1)} onContinue={next} continueLabel={step === steps.length - 1 ? 'Send invitation' : 'Continue'} busy={busy} final={step === steps.length - 1}>
        {step === 0 && <div className="grid gap-4 sm:grid-cols-2 max-w-2xl">
          <Input label="First name" value={values.firstName} onChange={e => setField('firstName', e.target.value)} error={errors.firstName} />
          <Input label="Last name" value={values.lastName} onChange={e => setField('lastName', e.target.value)} error={errors.lastName} />
        </div>}
        {step === 1 && <div className="grid gap-4 max-w-2xl">
          <Input label="Email address" type="email" value={values.email} onChange={e => setField('email', e.target.value)} error={errors.email} />
          <Input label="Username (optional)" value={values.username} onChange={e => setField('username', e.target.value)} />
        </div>}
        {step === 2 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Department (optional)</span><select value={values.departmentId} onChange={e=>setField('departmentId',e.target.value)} className="stoxa-input"><option value="">No department</option>{departments.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}</select></label>
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Business unit (optional)</span><select value={values.businessUnitId} onChange={e=>setField('businessUnitId',e.target.value)} className="stoxa-input"><option value="">No business unit</option>{businessUnits.map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></label>
        </div>}
        {step === 3 && <div className="grid gap-4 max-w-2xl">
          <label className="block"><span className="mb-1.5 block text-sm font-medium text-heading">Role (optional)</span><select value={values.roleId} onChange={e=>setField('roleId',e.target.value)} className="stoxa-input"><option value="">Select a role</option>{roles.map(r => <option key={r.id || r.roleId} value={r.id || r.roleId}>{r.name}</option>)}</select></label>
          <p className="text-sm text-body">Roles control permissions through the STOXA centrally defined permission catalogue. You can also assign roles after invitation.</p>
        </div>}
        {step === 4 && <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Name</p><p className="mt-1 text-sm font-semibold text-heading">{[values.firstName, values.lastName].filter(Boolean).join(' ') || '?'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Email</p><p className="mt-1 text-sm font-semibold text-heading">{values.email || '?'}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Role</p><p className="mt-1 text-sm font-semibold text-heading">{roleName}</p></div>
          <div className="rounded-panel bg-surface/40 p-4"><p className="text-xs text-body">Department / Unit</p><p className="mt-1 text-sm font-semibold text-heading">{deptName} ? {buName}</p></div>
        </div>}
        <ErrorMessage>{submitError}</ErrorMessage>
      </AccessWizard>
    </div>
  )
}
