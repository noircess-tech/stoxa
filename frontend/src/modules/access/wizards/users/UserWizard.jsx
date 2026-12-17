import { useMemo, useRef, useState } from 'react'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import SuccessMessage from '../../../../components/feedback/SuccessMessage.jsx'
import FormActions from '../../../../components/forms/FormActions.jsx'
import StepIndicator from '../../../../components/navigation/StepIndicator.jsx'
import StepProgressBar from '../../../../components/navigation/StepProgressBar.jsx'
import Button from '../../../../components/ui/Button.jsx'
import Card from '../../../../components/ui/Card.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import { useWorkspace } from '../../../workspace/hooks/useWorkspace.js'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { useDepartments } from '../../hooks/useDepartments.js'
import { useModuleAssignments } from '../../hooks/useModuleAssignments.js'
import { useRoles } from '../../hooks/useRoles.js'
import {
  buildUserInvitePayload,
  emptyUserInvite,
  isBusinessUnitEligible,
  isRoleEligible,
  validateUserInvite,
  validateUserWizardStep,
} from '../../schemas/userSchemas.js'
import { inviteUser } from '../../services/userService.js'
import { listSummary } from '../../utils/accessFormatters.js'
import AccountSetupStep from './steps/AccountSetupStep.jsx'
import ModuleAccessStep from './steps/ModuleAccessStep.jsx'
import OrganisationAssignmentStep from './steps/OrganisationAssignmentStep.jsx'
import PersonalDetailsStep from './steps/PersonalDetailsStep.jsx'
import ReviewStep from './steps/ReviewStep.jsx'
import RoleAssignmentStep from './steps/RoleAssignmentStep.jsx'

const STEPS = [
  { id: 'personal', label: 'Personal details', intro: 'Enter the user’s personal information to begin onboarding.' },
  { id: 'account', label: 'Account setup', intro: 'Configure the account invitation and onboarding method.' },
  { id: 'organisation', label: 'Organisational assignment', intro: 'Assign the user to applicable departments and business units.' },
  { id: 'roles', label: 'Role assignment', intro: 'Assign one or multiple eligible organisational roles.' },
  { id: 'modules', label: 'Module access', intro: 'Review the user’s resulting module availability.' },
  { id: 'review', label: 'Review & create', intro: 'Review all details and confirm to create the user and issue an invitation.' },
]

export default function UserWizard({ basePath = '' }) {
  const { state: auth } = useAuth()
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const organisationName = workspace?.organisation?.name || ''
  const subscribedModuleCodes = workspace?.entitlements?.moduleCodes ?? workspace?.subscription?.moduleCodes ?? []

  const departments = useDepartments()
  const businessUnits = useBusinessUnits()
  const roles = useRoles()
  const moduleAssignments = useModuleAssignments()

  const [step, setStep] = useState(0)
  const [highestStep, setHighestStep] = useState(0)
  const [values, setValues] = useState(emptyUserInvite)
  const [errors, setErrors] = useState({})
  const [submitError, setSubmitError] = useState('')
  const [busy, setBusy] = useState(false)
  const [createdResult, setCreatedResult] = useState(null)
  const formRef = useRef(null)
  const pendingRef = useRef(false)

  const validationContext = useMemo(
    () => ({ businessUnits: businessUnits.items, roles: roles.items }),
    [businessUnits.items, roles.items]
  )

  const activeStep = STEPS[step] || STEPS[0]
  const isFinalStep = step === STEPS.length - 1
  const usersListPath = basePath ? `${basePath}/users` : '..'

  function setField(name, value) {
    setValues(prev => ({ ...prev, [name]: value }))
    setErrors(prev => ({ ...prev, [name]: undefined }))
    setSubmitError('')
  }

  function handleToggleDepartment(deptId) {
    setValues(prev => {
      const exists = prev.departmentIds.includes(deptId)
      const nextDeptIds = exists
        ? prev.departmentIds.filter(id => id !== deptId)
        : [...prev.departmentIds, deptId]

      // Keep only independent business units or units under remaining selected departments
      const nextUnitIds = prev.businessUnitIds.filter(unitId => {
        const unit = businessUnits.items.find(u => (u.id || u.businessUnitId) === unitId)
        return !unit || isBusinessUnitEligible(unit, nextDeptIds)
      })

      // Keep only roles eligible under the updated department/business unit assignments
      const nextRoleIds = prev.roleIds.filter(roleId => {
        const role = roles.items.find(r => (r.id || r.roleId) === roleId)
        return !role || isRoleEligible(role, nextDeptIds, nextUnitIds)
      })

      return {
        ...prev,
        departmentIds: nextDeptIds,
        businessUnitIds: nextUnitIds,
        roleIds: nextRoleIds,
      }
    })
    setHighestStep(prev => Math.min(prev, 2))
    setErrors(prev => ({ ...prev, departmentIds: undefined, businessUnitIds: undefined, roleIds: undefined }))
    setSubmitError('')
  }

  function handleToggleBusinessUnit(unitId) {
    setValues(prev => {
      const exists = prev.businessUnitIds.includes(unitId)
      const nextUnitIds = exists
        ? prev.businessUnitIds.filter(id => id !== unitId)
        : [...prev.businessUnitIds, unitId]

      const nextRoleIds = prev.roleIds.filter(roleId => {
        const role = roles.items.find(r => (r.id || r.roleId) === roleId)
        return !role || isRoleEligible(role, prev.departmentIds, nextUnitIds)
      })

      return {
        ...prev,
        businessUnitIds: nextUnitIds,
        roleIds: nextRoleIds,
      }
    })
    setHighestStep(prev => Math.min(prev, 2))
    setErrors(prev => ({ ...prev, businessUnitIds: undefined, roleIds: undefined }))
    setSubmitError('')
  }

  function handleToggleRole(roleId) {
    setValues(prev => {
      const exists = prev.roleIds.includes(roleId)
      const nextRoleIds = exists
        ? prev.roleIds.filter(id => id !== roleId)
        : [...prev.roleIds, roleId]
      return { ...prev, roleIds: nextRoleIds }
    })
    setErrors(prev => ({ ...prev, roleIds: undefined }))
    setSubmitError('')
  }

  function focusFirstInvalid(stepErrors) {
    const firstField = Object.keys(stepErrors)[0]
    if (firstField) {
      formRef.current?.elements?.namedItem(firstField)?.focus?.()
    }
  }

  function handleSelectStep(targetIndex) {
    if (busy || targetIndex === step || targetIndex > highestStep) return
    setSubmitError('')

    if (targetIndex < step) {
      setErrors({})
      setStep(targetIndex)
      return
    }

    // Returning forward to an already unlocked step: verify every intermediate step remains valid
    for (let idx = step; idx < targetIndex; idx++) {
      const stepErrors = validateUserWizardStep(STEPS[idx].id, values, validationContext)
      if (Object.keys(stepErrors).length > 0) {
        setStep(idx)
        setErrors(stepErrors)
        setHighestStep(idx)
        return
      }
    }

    setErrors({})
    setStep(targetIndex)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (pendingRef.current) return
    setSubmitError('')

    const stepErrors = validateUserWizardStep(activeStep.id, values, validationContext)
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors)
      focusFirstInvalid(stepErrors)
      return
    }

    if (!isFinalStep) {
      const nextIndex = step + 1
      setErrors({})
      setStep(nextIndex)
      setHighestStep(prev => Math.max(prev, nextIndex))
      return
    }

    const allErrors = validateUserInvite(values, validationContext)
    if (Object.keys(allErrors).length > 0) {
      setErrors(allErrors)
      const firstInvalidStep = STEPS.findIndex(
        item => Object.keys(validateUserWizardStep(item.id, values, validationContext)).length > 0
      )
      if (firstInvalidStep >= 0) {
        setStep(firstInvalidStep)
      }
      return
    }

    if (!orgId) {
      setSubmitError('Organisation context could not be verified. Refresh and try again.')
      return
    }
    if (!auth?.csrfToken) {
      setSubmitError('Your session could not be verified. Refresh and try again.')
      return
    }

    pendingRef.current = true
    setBusy(true)
    try {
      const payload = buildUserInvitePayload(values)
      const result = await inviteUser(orgId, payload, { csrfToken: auth.csrfToken })
      setCreatedResult({ payload, response: result })
    } catch (err) {
      setSubmitError(err?.message || 'We could not create this user.')
    } finally {
      pendingRef.current = false
      setBusy(false)
    }
  }

  function resetWizard() {
    setValues(emptyUserInvite)
    setErrors({})
    setSubmitError('')
    setCreatedResult(null)
    setStep(0)
    setHighestStep(0)
  }

  const selectedDepartments = departments.items.filter(dept =>
    values.departmentIds.includes(dept.id || dept.departmentId)
  )
  const selectedBusinessUnits = businessUnits.items.filter(unit =>
    values.businessUnitIds.includes(unit.id || unit.businessUnitId)
  )
  const selectedRoles = roles.items.filter(role =>
    values.roleIds.includes(role.id || role.roleId)
  )

  if (createdResult) {
    const fullName = [createdResult.payload.firstName, createdResult.payload.lastName].filter(Boolean).join(' ')
    return (
      <div className="workspace-wizard">
        <section className="workspace-frame registration-panel space-y-6">
          <div className="space-y-2">
            <h1 tabIndex={-1}>User created</h1>
            <p className="page-intro">
              The organisation membership has been created and the onboarding invitation has been issued.
            </p>
          </div>

          <SuccessMessage>
            {fullName} ({createdResult.payload.email}) has been invited to {organisationName || 'this organisation'}.
          </SuccessMessage>

          <Card as="section" surface="inset">
            <h2 className="text-base font-bold text-heading">Summary</h2>
            <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-sm text-body">Name</dt>
                <dd className="mt-1 wrap-anywhere font-semibold text-heading">{fullName}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-body">Email</dt>
                <dd className="mt-1 wrap-anywhere font-semibold text-heading">{createdResult.payload.email}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-body">Departments</dt>
                <dd className="mt-1 wrap-anywhere font-semibold text-heading">{listSummary(selectedDepartments)}</dd>
              </div>
              <div className="min-w-0">
                <dt className="text-sm text-body">Roles</dt>
                <dd className="mt-1 wrap-anywhere font-semibold text-heading">{listSummary(selectedRoles)}</dd>
              </div>
            </dl>
          </Card>

          <FormActions className="justify-end gap-3">
            <Button type="button" variant="outline" onClick={resetWizard}>
              Create Another User
            </Button>
            <Button to={usersListPath}>
              View Users
            </Button>
          </FormActions>
        </section>
      </div>
    )
  }

  return (
    <div className="workspace-wizard">
      <div className="registration-layout">
        <nav className="registration-progress workspace-frame" aria-label="User creation progress">
          <ol>
            {STEPS.map((item, index) => {
              const current = index === step
              const unlocked = index <= highestStep
              const stepValid = Object.keys(validateUserWizardStep(item.id, values, validationContext)).length === 0
              const complete = !current && index < highestStep && stepValid

              return (
                <StepIndicator
                  key={item.id}
                  label={item.label}
                  number={index + 1}
                  current={current}
                  complete={complete}
                  onSelect={!current && unlocked ? () => handleSelectStep(index) : undefined}
                />
              )
            })}
          </ol>
          <div className="mx-2 my-2">
            <StepProgressBar current={step + 1} total={STEPS.length} label="User creation progress" />
          </div>
        </nav>

        <section className="registration-panel workspace-frame">
          <h1 tabIndex={-1}>Create user</h1>
          <p className="page-intro">{activeStep.intro}</p>

          <form
            ref={formRef}
            className="registration-form"
            onSubmit={handleSubmit}
            noValidate
            aria-busy={busy}
          >
            {step === 0 && (
              <PersonalDetailsStep
                values={values}
                errors={errors}
                onChange={setField}
                disabled={busy}
              />
            )}

            {step === 1 && (
              <AccountSetupStep
                values={values}
                errors={errors}
                onChange={setField}
                disabled={busy}
              />
            )}

            {step === 2 && (
              <OrganisationAssignmentStep
                organisationName={organisationName}
                departments={departments.items}
                departmentsLoading={departments.loading}
                departmentsError={departments.error}
                onRetryDepartments={departments.refresh}
                businessUnits={businessUnits.items}
                businessUnitsLoading={businessUnits.loading}
                businessUnitsError={businessUnits.error}
                onRetryBusinessUnits={businessUnits.refresh}
                values={values}
                errors={errors}
                onToggleDepartment={handleToggleDepartment}
                onToggleBusinessUnit={handleToggleBusinessUnit}
                disabled={busy}
              />
            )}

            {step === 3 && (
              <RoleAssignmentStep
                roles={roles.items}
                rolesLoading={roles.loading}
                rolesError={roles.error}
                onRetryRoles={roles.refresh}
                values={values}
                errors={errors}
                onToggleRole={handleToggleRole}
                disabled={busy}
              />
            )}

            {step === 4 && (
              <ModuleAccessStep
                subscribedModuleCodes={subscribedModuleCodes}
                moduleAssignments={moduleAssignments.items}
                assignmentsLoading={moduleAssignments.loading}
                assignmentsError={moduleAssignments.error}
                onRetryAssignments={moduleAssignments.refresh}
                selectedRoles={selectedRoles}
                selectedDepartmentIds={values.departmentIds}
                selectedBusinessUnitIds={values.businessUnitIds}
              />
            )}

            {step === 5 && (
              <ReviewStep
                values={values}
                errors={errors}
                organisationName={organisationName}
                selectedDepartments={selectedDepartments}
                selectedBusinessUnits={selectedBusinessUnits}
                selectedRoles={selectedRoles}
                subscribedModuleCodes={subscribedModuleCodes}
                onToggleConfirm={checked => setField('confirmed', checked)}
                disabled={busy}
              />
            )}

            <ErrorMessage className="mt-4">{submitError}</ErrorMessage>

            <FormActions className="justify-end">
              <Button type="submit" disabled={busy}>
                {busy
                  ? (isFinalStep ? 'Creating User…' : 'Validating…')
                  : (isFinalStep ? 'Create User' : 'Continue')}
              </Button>
            </FormActions>
          </form>
        </section>
      </div>
    </div>
  )
}
