import { Link } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import PasswordInput from '../../authentication/components/PasswordInput.jsx'
import { validateAdminLogin } from '../validation/adminLoginSchema.js'

const fields = [
  { name: 'identifier', label: 'Username or email', autoComplete: 'username', maxLength: 254,
    inputProps: { autoCapitalize: 'none', spellCheck: false } },
  { name: 'password', label: 'Password', autoComplete: 'current-password',
    inputComponent: PasswordInput },
]

export default function AdminLoginForm({ onSubmit }) {
  return (
    <RegistrationForm fields={fields} validate={validateAdminLogin} onSubmit={onSubmit}
      renderFields={render => <div className="grid gap-4">
        {fields.map(render)}
        <Link to={adminPaths.forgotPassword} className="text-action justify-self-end text-sm">Forgot password?</Link>
      </div>}
      submitLabel="Sign in" pendingLabel="Signing in…" submitClassName="w-full" />
  )
}
