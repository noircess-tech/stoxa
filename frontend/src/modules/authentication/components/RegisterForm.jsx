import { accountFields } from '../../../../../shared/onboarding/registration.mjs'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { maximumPasswordLength } from '../validation/passwordSchema.js'
import { validateOwnerRegistration } from '../validation/registerSchema.js'
import EmailInput from './EmailInput.jsx'
import PasswordInput from './PasswordInput.jsx'
import PhoneInput from './PhoneInput.jsx'
import TermsCheckbox from './TermsCheckbox.jsx'

const controls = { email: EmailInput, phoneNumber: PhoneInput }
const fields = [
  ...accountFields.filter(field => field.name !== 'password').map(field => ({ ...field, inputComponent: controls[field.name] })),
  { name: 'username', label: 'Username', autoComplete: 'username', maxLength: 30,
    hint: 'Use 3–30 letters, numbers, periods, underscores or hyphens. Start with a letter or number.',
    inputProps: { autoCapitalize: 'none', spellCheck: false } },
  { name: 'password', label: 'Create password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { showStrength: true } },
  { name: 'confirmPassword', label: 'Confirm password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { visibilityLabel: 'password confirmation' } },
]

export default function RegisterForm({ initialValues, submit }) {
  return <RegistrationForm fields={fields} initialValues={initialValues} submitLabel="Create Account"
    validate={validateOwnerRegistration} onSubmit={submit} terms={TermsCheckbox} />
}
