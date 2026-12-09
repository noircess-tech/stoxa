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

const standardFields = [usernameField, passwordField]
const confirmationFields = [
  { ...usernameField, readOnly: true },
  { ...passwordField, label: 'Confirm password' },
]

export default function LoginForm({ username, onSubmit, adminConfirmation = false, onCancel }) {
  const [signInAsAdmin, setSignInAsAdmin] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const fields = adminConfirmation ? confirmationFields : standardFields

  async function handleSubmit(values) {
    if (adminConfirmation && !signInAsAdmin) {
      return { form: 'Confirm administrator access before continuing.' }
    }
    setSubmitting(true)
    try {
      return await onSubmit({
        ...values,
        username: adminConfirmation ? username : values.username,
        signInAsAdmin: adminConfirmation && signInAsAdmin,
      })
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <RegistrationForm
      fields={fields}
      initialValues={{ username }}
      validate={validateLogin}
      renderFields={render => (
        <div className="grid gap-4">
          {fields.map(render)}

          {adminConfirmation && (
            <>
              <p className="text-sm text-body">
                Your administrator credentials have been verified. Re-enter your password to continue.
              </p>
              <label className="flex cursor-pointer items-center gap-2 text-sm text-body">
                <input
                  type="checkbox"
                  checked={signInAsAdmin}
                  disabled={submitting}
                  onChange={event => setSignInAsAdmin(event.target.checked)}
                  className="size-4 cursor-pointer accent-current"
                />
                <span>Sign in as administrator</span>
              </label>
              <button type="button" disabled={submitting} onClick={onCancel}
                className="text-action justify-self-start text-sm disabled:opacity-50">
                Back to sign in
              </button>
            </>
          )}
          <Link
            to={adminConfirmation ? adminPaths.forgotPassword : passwordResetPaths.request}
            className="text-action justify-self-end text-sm"
          >
            Forgot password?
          </Link>
        </div>
      )}
      submitClassName="w-full"
      submitLabel={adminConfirmation ? "Continue" : "Sign In"}
      pendingLabel={adminConfirmation ? "Confirming access..." : "Signing in..."}
      onSubmit={handleSubmit}
    />
  )
}