import { Link } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { passwordResetPaths } from '../../../constants/routePaths.js'
import { validateLogin } from '../validation/loginSchema.js'
import { maximumPasswordLength } from '../validation/passwordSchema.js'
import PasswordInput from './PasswordInput.jsx'

const usernameField = { name: 'username', label: 'Username', autoComplete: 'username', maxLength: 254,
  inputProps: { autoCapitalize: 'none', spellCheck: false } }
const passwordField = { name: 'password', label: 'Password', autoComplete: 'current-password',
  maxLength: maximumPasswordLength * 2, inputComponent: PasswordInput }

const fields = [usernameField, passwordField]

export default function LoginForm({ username, onSubmit }) {
  return (
    <RegistrationForm fields={fields} initialValues={{ username }} validate={validateLogin}
      renderFields={render => (
        <div className="grid gap-4">
          {fields.map(render)}
          <Link to={passwordResetPaths.request} className="text-action justify-self-end text-sm">Forgot password?</Link>
        </div>
      )}
      submitClassName="w-full" submitLabel="Sign In" pendingLabel="Signing in…" onSubmit={onSubmit} />
  )
}
