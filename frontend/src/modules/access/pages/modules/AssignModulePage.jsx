import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import { useModuleAssignments } from '../../hooks/useModuleAssignments.js'
import { useUsers } from '../../hooks/useUsers.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { assignModule } from '../../services/moduleAccessService.js'
import { emptyModuleAssignment, validateModuleAssignment } from '../../schemas/moduleAccessSchemas.js'

const steps = [
  { id: 'module', label: 'Module', description: 'Choose the module to assign.' },
  { id: 'target', label: 'Assignment target', description: 'Select who receives access.' },
  { id: 'review', label: 'Review & assign', description: 'Confirm the assignment.' },
]

export default function AssignModulePage({ basePath = '' }) {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useModuleAssignments()
  const { items: users } = useUsers()
  const { items: roles } = useRoles()
  const { items: departments } = useDepartments()
  const { items: businessUnits } = useBusinessUnits()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState(emptyModuleAssignment)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const setField = (name, value) => {
    setValues(v => ({ ...v, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
    setSubmitError('')
  }

  const listPath = basePath ? `${basePath}/modules` : '..'

  const targets = useMemo(() => ({
    USER: users.map(u => ({ id: u.id || u.userId, name: [u.firstName, u.lastName].filter(Boolean).join(' ') || u.name || u.email || u.id })),
    ROLE: roles.map(r => ({ id: r.id || r.roleId, name: r.name || r.id })),
    DEPARTMENT: departments.map(d => ({ id: d.id, name: d.name || d.id })),
    BUSINESS_UNIT: businessUnits.map(b => ({ id: b.id, name: b.name || b.id })),
  }), [users, roles, departments, businessUnits])

  function validateStep(index) {
    if (index === 0) return Boolean(values.moduleCode)
    if (index === 1) return Object.keys(validateModuleAssignment(values)).length === 0
    return true
  }

  function next() {
    setSubmitError('')
    const e = step === 0 ? (!values.moduleCode ? { moduleCode: 'Select a module.' } : {}) : step === 1 ? validateModuleAssignment(values) : {}
    setErrors(e)
    if (Object.keys(e).length) return
    if (step < steps.length - 1) return setStep(step + 1)
    return submit()
  }

  async function submit() {
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setSubmitError('')
    try { await assignModule(orgId, values, { csrfToken: state.csrfToken }); navigate(listPath) }
    catch (err) { setSubmitError(err.message || 'Could not assign module.') } finally { setBusy(false) }
  }

  const targetName = targets[values.targetType]?.find(t => t.id === values.targetId)?.name || values.targetId || '—'

  return (
    <AccessWizard
      breadcrumbs={[
        { label: 'Access', to: basePath || '../..' },
        { label: 'Modules', to: listPath },
        { label: 'Assign module' },
      ]}
      eyebrow="Access · Modules"
      title="Assign module"
      description="Assign an available STOXA module to a user, role, department, or business unit."
      steps={steps}
      step={step}
      onStepChange={setStep}
      validateStep={validateStep}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      onCancel={() => navigate(listPath)}
      onContinue={next}
      continueLabel={step === steps.length - 1 ? 'Assign module' : 'Next Step'}
      busy={busy}
      final={step === steps.length - 1}
    >
      {step === 0 && (
        <div className="grid gap-4 max-w-2xl">
          <Input label="Module code" value={values.moduleCode} onChange={e => setField('moduleCode', e.target.value.toUpperCase())} error={errors.moduleCode} placeholder="e.g. INVENTORY" />
          <p className="text-sm text-body">Module availability depends on your organisation subscription/entitlements. The backend enforces final availability rules.</p>
        </div>
      )}
      {step === 1 && (
        <div className="grid gap-4 max-w-2xl">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Target type</span>
            <select value={values.targetType} onChange={e => { setField('targetType', e.target.value); setField('targetId', '') }} className="stoxa-input">
              {['USER', 'ROLE', 'DEPARTMENT', 'BUSINESS_UNIT'].map(v => <option key={v} value={v}>{v.replaceAll('_', ' ')}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Target</span>
            <select value={values.targetId} onChange={e => setField('targetId', e.target.value)} className="stoxa-input">
              <option value="">Select target</option>
              {(targets[values.targetType] || []).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}
            </select>
            {errors.targetId && <span className="mt-1.5 block text-sm text-red-400">{errors.targetId}</span>}
          </label>
          <p className="text-sm text-body">If the target list is empty, create the target first or ensure the access API is available.</p>
        </div>
      )}
      {step === 2 && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Module</p><p className="mt-1 text-sm font-semibold text-heading">{values.moduleCode || '—'}</p></div>
          <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Target type</p><p className="mt-1 text-sm font-semibold text-heading">{values.targetType.replaceAll('_', ' ')}</p></div>
          <div className="public-inset rounded-card p-4 sm:col-span-2"><p className="text-xs text-body">Target</p><p className="mt-1 text-sm font-semibold text-heading">{targetName}</p></div>
        </div>
      )}
      <ErrorMessage className="mt-4">{submitError}</ErrorMessage>
    </AccessWizard>
  )
}
