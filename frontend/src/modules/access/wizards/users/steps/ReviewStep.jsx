import { useId } from 'react'
import FormError from '../../../../../components/forms/FormError.jsx'
import Card from '../../../../../components/ui/Card.jsx'
import Checkbox from '../../../../../components/ui/Checkbox.jsx'
import { USER_ONBOARDING_METHODS } from '../../../schemas/userSchemas.js'
import { listSummary, titleCase } from '../../../utils/accessFormatters.js'

export default function ReviewStep({
  values,
  errors,
  organisationName,
  selectedDepartments,
  selectedBusinessUnits,
  selectedRoles,
  subscribedModuleCodes,
  onToggleConfirm,
  disabled,
}) {
  const confirmId = useId()
  const errorId = `${confirmId}-error`
  const onboardingLabel =
    USER_ONBOARDING_METHODS.find(option => option.value === values.onboardingMethod)?.label ||
    values.onboardingMethod

  return (
    <div className="grid gap-4">
      <Card as="section" surface="inset">
        <h3 className="text-base font-bold text-heading">Personal details</h3>
        <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-body">Full name</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">
              {[values.firstName, values.lastName].filter(Boolean).join(' ') || '—'}
            </dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Email address</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{values.email || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Phone number</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{values.phoneNumber || '—'}</dd>
          </div>
          {values.username?.trim() && (
            <div className="min-w-0">
              <dt className="text-sm text-body">Username</dt>
              <dd className="mt-1 wrap-anywhere font-semibold text-heading">{values.username.trim()}</dd>
            </div>
          )}
        </dl>
      </Card>

      <Card as="section" surface="inset">
        <h3 className="text-base font-bold text-heading">Account &amp; organisation membership</h3>
        <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-body">Organisation</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{organisationName || '—'}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Onboarding method</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{onboardingLabel}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Departments</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{listSummary(selectedDepartments)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Business units</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{listSummary(selectedBusinessUnits)}</dd>
          </div>
        </dl>
      </Card>

      <Card as="section" surface="inset">
        <h3 className="text-base font-bold text-heading">Roles &amp; module access</h3>
        <dl className="mt-3 grid gap-x-6 gap-y-3 sm:grid-cols-2">
          <div className="min-w-0">
            <dt className="text-sm text-body">Assigned roles</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">{listSummary(selectedRoles)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="text-sm text-body">Entitled modules</dt>
            <dd className="mt-1 wrap-anywhere font-semibold text-heading">
              {subscribedModuleCodes.length
                ? subscribedModuleCodes.map(titleCase).join(', ')
                : 'None'}
            </dd>
          </div>
        </dl>
      </Card>

      <div className="terms-field">
        <label className="terms-control cursor-pointer" htmlFor={confirmId}>
          <Checkbox
            id={confirmId}
            name="confirmed"
            checked={Boolean(values.confirmed)}
            disabled={disabled}
            required
            aria-invalid={Boolean(errors.confirmed)}
            aria-describedby={errors.confirmed ? errorId : undefined}
            onChange={event => onToggleConfirm(event.target.checked)}
          />
          <span>
            I confirm these user details, organisational assignments, and role assignments and authorise creating the membership and issuing the invitation.
          </span>
        </label>
        <FormError id={errorId}>{errors.confirmed}</FormError>
      </div>
    </div>
  )
}
