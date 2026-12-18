import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../components/ui/Input.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessWizard from '../../components/shared/AccessWizard.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useRoles } from '../../hooks/useRoles.js'
import { createRole } from '../../services/roleService.js'
import { emptyRole, validateRole } from '../../schemas/roleSchemas.js'

const steps = [
  { id: 'details', label: 'Role details', description: 'Name and purpose of the role.' },
  { id: 'permissions', label: 'Permissions', description: 'Select STOXA-defined permissions.' },
  { id: 'scope', label: 'Scope & restrictions', description: 'Set where this role applies.' },
  { id: 'review', label: 'Review & create', description: 'Confirm and create the role.' },
]

export default function CreateRolePage({ basePath = '' }) {
  const navigate = useNavigate()
  const { state } = useAuth()
  const { orgId } = useRoles()
  const { items: permissionItems } = usePermissions()
  const [step, setStep] = useState(0)
  const [values, setValues] = useState({ ...emptyRole, dataScope: 'ALL_RECORDS', restrictions: '' })
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)

  const listPath = basePath ? `${basePath}/roles` : '..'

  function setField(name, value) {
    setValues(v => ({ ...v, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
    setSubmitError('')
  }

  function validateStep(index) {
    if (index === 0) return Object.keys(validateRole(values)).length === 0
    if (index === 1) return values.permissions.length > 0
    return true
  }

  function next() {
    setSubmitError('')
    if (step === 0) {
      const nextErrors = validateRole(values)
      setErrors(nextErrors)
      if (Object.keys(nextErrors).length) return
    }
    if (step === 1 && values.permissions.length === 0) {
      setSubmitError('Select at least one permission for this role.')
      return
    }
    if (step < steps.length - 1) return setStep(step + 1)
    return submit()
  }

  async function submit() {
    if (!state?.csrfToken) { setSubmitError('Your session could not be verified. Refresh and try again.'); return }
    setBusy(true); setSubmitError('')
    try {
      await createRole(orgId, { ...values, permissionCodes: values.permissions }, { csrfToken: state.csrfToken })
      navigate(listPath)
    } catch (err) { setSubmitError(err.message || 'Could not create role.') } finally { setBusy(false) }
  }

  return (
    <AccessWizard
      breadcrumbs={[
        { label: 'Access', to: basePath || '../..' },
        { label: 'Roles', to: listPath },
        { label: 'Create role' },
      ]}
      eyebrow="Access · Roles"
      title="Create role"
      description="Create a role using the STOXA centrally defined permission catalogue. Organisations assign permissions; they do not create new permission codes."
      steps={steps}
      step={step}
      onStepChange={setStep}
      validateStep={validateStep}
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      onCancel={() => navigate(listPath)}
      onContinue={next}
      continueLabel={step === steps.length - 1 ? 'Create role' : 'Next Step'}
      busy={busy}
      final={step === steps.length - 1}
    >
      {step === 0 && (
        <div className="grid gap-4 max-w-2xl">
          <Input label="Role name" value={values.name} onChange={e => setField('name', e.target.value)} error={errors.name} placeholder="e.g. Finance Approver" />
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Description</span>
            <textarea value={values.description} onChange={e => setField('description', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" placeholder="What this role is responsible for." />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Default status</span>
            <select value={values.status || 'ACTIVE'} onChange={e => setField('status', e.target.value)} className="stoxa-input">
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </label>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="public-inset rounded-control px-4 py-3 text-sm text-body">
            <span className="font-medium text-heading">STOXA catalogue:</span> Permissions are centrally defined by STOXA. Select the permissions this role should have.
          </div>
          <PermissionMatrix
            items={permissionItems}
            selected={values.permissions}
            onChange={permissions => setField('permissions', permissions)}
            emptyMessage="No permissions catalogue loaded."
          />
        </div>
      )}

      {step === 2 && (
        <div className="grid gap-5 max-w-2xl">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Organisational scope</span>
            <select value={values.scopeType} onChange={e => setField('scopeType', e.target.value)} className="stoxa-input">
              <option value="ORGANISATION">Organisation</option>
              <option value="BUSINESS_UNIT">Business unit</option>
              <option value="DEPARTMENT">Department</option>
              <option value="SELF">Self</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Data scope</span>
            <select value={values.dataScope} onChange={e => setField('dataScope', e.target.value)} className="stoxa-input">
              <option value="ALL_RECORDS">All records in scope</option>
              <option value="ASSIGNED_RECORDS">Assigned records only</option>
              <option value="OWN_RECORDS">Own records only</option>
              <option value="TEAM_RECORDS">Team / department records</option>
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Restrictions / separation-of-duties note (optional)</span>
            <textarea value={values.restrictions} onChange={e => setField('restrictions', e.target.value)} rows={4} className="stoxa-input min-h-24 py-3" placeholder="e.g. Cannot approve records they created." />
          </label>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Role name</p><p className="mt-1 text-sm font-semibold text-heading">{values.name || '—'}</p></div>
            <div className="public-inset rounded-card p-4"><p className="text-xs text-body">Scope</p><p className="mt-1 text-sm font-semibold text-heading">{values.scopeType.replace('_', ' ')} / {values.dataScope.replaceAll('_', ' ')}</p></div>
            <div className="public-inset rounded-card p-4 sm:col-span-2"><p className="text-xs text-body">Description</p><p className="mt-1 text-sm text-heading">{values.description || 'No description'}</p></div>
          </div>
          <div className="public-inset rounded-card p-4">
            <p className="text-sm font-medium text-heading">Selected permissions</p>
            <p className="mt-1 text-sm text-body">{values.permissions.length} permission(s) selected from the STOXA central catalogue.</p>
          </div>
        </div>
      )}

      <ErrorMessage className="mt-4">{submitError}</ErrorMessage>
    </AccessWizard>
  )
}
