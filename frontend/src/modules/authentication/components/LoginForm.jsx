import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { validateLogin } from '../validation/loginSchema.js'
import { maximumPasswordLength } from '../validation/registerSchema.js'
import PasswordInput from './PasswordInput.jsx'

const fields = [
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'username', maxLength: 254 },
  { name: 'password', label: 'Password', autoComplete: 'current-password',
    maxLength: maximumPasswordLength * 2, inputComponent: PasswordInput },
]

export default function LoginForm({ email, onSubmit }) {
  return (
    <RegistrationForm fields={fields} initialValues={{ email }} validate={validateLogin}
      submitLabel="Sign In" pendingLabel="Signing in…" onSubmit={onSubmit} />
  )
}
