import { validatePassword } from '../../authentication/validation/passwordSchema.js'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import FormError from '../../../components/forms/FormError.jsx'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import PasswordInput from '../../authentication/components/PasswordInput.jsx'
import { maximumPasswordLength } from '../../authentication/validation/passwordSchema.js'
import { usernameHint } from '../../authentication/validation/usernameSchema.js'
import { validateAdminAccountSetup } from '../validation/adminAccountSetupSchema.js'

const fields = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name', maxLength: 80 },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name', maxLength: 80 },
  { name: 'username', label: 'Username', autoComplete: 'username', maxLength: 30,
    hint: usernameHint, inputProps: { autoCapitalize: 'none', spellCheck: false } },
  { name: 'phoneNumber', label: 'Phone number', type: 'tel', autoComplete: 'tel', maxLength: 32 },
  { name: 'jobTitle', label: 'Job title', autoComplete: 'organization-title', maxLength: 100 },
  { name: 'password', label: 'Create password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { showStrength: true } },
  { name: 'confirmPassword', label: 'Confirm password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { visibilityLabel: 'password confirmation' } },
]

function RoleAcceptance({ checked, pending, error, onChange }) {
  return <div><label className="flex gap-3 text-sm"><Checkbox name="termsAccepted" checked={checked} disabled={pending}
    onChange={event => onChange(event.target.checked)} />
    I explicitly accept the assigned platform administrator role.</label><FormError>{error}</FormError></div>
}
const linkedFields = [
  { name: 'currentPassword', label: 'Current customer account password', autoComplete: 'current-password', maxLength: 256, inputComponent: PasswordInput },
  ...fields.filter(field => ['password', 'confirmPassword'].includes(field.name)),
]
function validateLinked(values) {
  const errors = validatePassword(values)
  if (values.password && values.password === values.currentPassword) errors.password = 'Choose a different password for the Admin Portal.'
  if (!values.currentPassword) errors.currentPassword = 'Enter the current password for this existing STOXA account.'
  if (!values.termsAccepted) errors.termsAccepted = 'Accept the assigned role to continue.'
  return errors
}

export default function AdminAccountSetupForm({ invitation, onSubmit }) {
  return (
    <>
      <div className="public-inset mt-6 rounded-card px-4 py-3 text-sm sm:px-5">
        <p className="text-body">Invitation email</p>
        <p className="wrap-anywhere font-semibold text-heading">{invitation.email}</p>
        <p className="mt-3 text-body">Assigned role</p>
        <p className="font-semibold text-heading">{invitation.role.replaceAll('_', ' ')}</p>
      </div>
      {invitation.existingAccount && <p className="mt-4 text-sm">This email already has a STOXA account. Verify its current password and create a separate Admin Portal password. Your customer password, profile and organisation memberships will not change. You can sign in to the Admin Portal using this email or your existing username.</p>}
      <RegistrationForm fields={invitation.existingAccount ? linkedFields : fields}
        terms={invitation.existingAccount ? RoleAcceptance : undefined}
        validate={invitation.existingAccount ? validateLinked : validateAdminAccountSetup}
        onSubmit={values => onSubmit({ ...values, ...(invitation.existingAccount ? { acceptPlatformRole: values.termsAccepted === true } : {}) })}
        submitLabel="Create administrator account" pendingLabel="Creating account…" />
    </>
  )
}
