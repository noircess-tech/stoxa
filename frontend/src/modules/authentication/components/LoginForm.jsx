import { useState } from 'react'
import { Link } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { adminPaths, passwordResetPaths } from '../../../constants/routePaths.js'
import { validateLogin } from '../validation/loginSchema.js'
import { maximumPasswordLength } from '../validation/passwordSchema.js'
import PasswordInput from './PasswordInput.jsx'

const usernameField = {
  name: 'username',
  label: 'Username or email',
  autoComplete: 'username',
  maxLength: 254,
  inputProps: {
    autoCapitalize: 'none',
    spellCheck: false,
  },
}

const passwordField = {
  name: 'password',
  label: 'Password',
  autoComplete: 'current-password',
  maxLength: maximumPasswordLength * 2,
  inputComponent: PasswordInput,
}

const fields = [usernameField, passwordField]

export default function LoginForm({ username, onSubmit }) {
  const [signInAsAdmin, setSignInAsAdmin] = useState(false)

  function handleSubmit(values, ...args) {
    return onSubmit({
      ...values,
      signInAsAdmin,
    }, ...args)
  }

  return (
    <RegistrationForm
      fields={fields}
      initialValues={{ username }}
      validate={validateLogin}
      renderFields={render => (
        <div className="grid gap-4">
          {fields.map(render)}

          <div className="flex items-center justify-between gap-3">
            <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
              <input
                type="checkbox"
                checked={signInAsAdmin}
                onChange={event =>
                  setSignInAsAdmin(event.target.checked)
                }
                className="size-4 cursor-pointer accent-current"
              />

              <span>Sign in as administrator</span>
            </label>

            <Link
              to={
                signInAsAdmin
                  ? adminPaths.forgotPassword
                  : passwordResetPaths.request
              }
              className="text-action text-sm"
            >
              Forgot password?
            </Link>
          </div>

          {signInAsAdmin && (
            <p className="text-xs text-body">
              Use your administrator credentials to access
              the internal workspace.
            </p>
          )}
        </div>
      )}
      submitClassName="w-full"
      submitLabel="Sign In"
      pendingLabel="Signing in..."
      onSubmit={handleSubmit}
    />
  )
}