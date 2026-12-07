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

export default function AdminAccountSetupForm({ invitation, onSubmit }) {
  return (
    <>
      <div className="public-inset mt-6 rounded-card px-4 py-3 text-sm sm:px-5">
        <p className="text-body">Invitation email</p>
        <p className="wrap-anywhere font-semibold text-heading">{invitation.email}</p>
        <p className="mt-3 text-body">Assigned role</p>
        <p className="font-semibold text-heading">{invitation.role.replaceAll('_', ' ')}</p>
      </div>
      <RegistrationForm fields={fields} validate={validateAdminAccountSetup} onSubmit={onSubmit}
        submitLabel="Create administrator account" pendingLabel="Creating account…" />
    </>
  )
}
