import { useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { passwordResetPaths } from '../../../constants/routePaths.js'
import PasswordInput from '../components/PasswordInput.jsx'
import { maximumPasswordLength, validatePassword } from '../validation/passwordSchema.js'

const fields = [
  { name: 'password', label: 'New password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { showStrength: true } },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { visibilityLabel: 'password confirmation' } },
]

export default function ResetPasswordPage() {
  const { challenge, proof, complete, reset } = useOutletContext()
  const [expired, setExpired] = useState(false)

  if (complete) return <Navigate to={passwordResetPaths.success} replace />
  if (!proof) return <Navigate to={challenge ? passwordResetPaths.verify : passwordResetPaths.request} replace />

  async function submit({ password }) {
    const result = await reset(password)
    if (result?.expired) setExpired(true)
    return result?.error ? { form: result.error } : {}
  }

  return (
    <>
      <h1 id="password-reset-title" tabIndex={-1} className="section-heading">Create a new password</h1>
      {expired ? (
        <div className="mt-5 space-y-4">
          <ErrorMessage>Your password reset has expired. Request a new code to continue.</ErrorMessage>
          <Button to={passwordResetPaths.request}>Request a new code</Button>
        </div>
      ) : (
        <>
          <p className="page-intro">Enter and confirm the password you’ll use to sign in.</p>
          <RegistrationForm fields={fields} validate={validatePassword} onSubmit={submit}
            submitLabel="Reset password" pendingLabel="Resetting password…" />
        </>
      )}
    </>
  )
}
