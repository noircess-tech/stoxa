import { Navigate, useNavigate } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import PasswordInput from '../../authentication/components/PasswordInput.jsx'
import { maximumPasswordLength, validatePassword } from '../../authentication/validation/passwordSchema.js'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'

const fields = [
  { name: 'password', label: 'New password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { showStrength: true } },
  { name: 'confirmPassword', label: 'Confirm new password', autoComplete: 'new-password', maxLength: maximumPasswordLength * 2,
    inputComponent: PasswordInput, inputProps: { visibilityLabel: 'password confirmation' } },
]

export default function AdminResetPasswordPage() {
  const { state, completeRecovery } = useAdminAuth()
  const navigate = useNavigate()

  if (!state.recovery?.resetToken) {
    return <Navigate to={state.recovery?.challengeId ? adminPaths.verifyRecovery : adminPaths.forgotPassword} replace />
  }

  async function submit(values) {
    const result = await completeRecovery(values.password)
    if (result?.ok) navigate(adminPaths.login, { replace: true, state: { resetComplete: true } })
    return result?.form ? { form: result.form } : {}
  }

  return (
    <>
      <h1 tabIndex={-1} className="section-heading">Create a new password</h1>
      <p className="page-intro">Enter and confirm the password you will use for the Admin Portal.</p>
      <RegistrationForm fields={fields} validate={validatePassword} onSubmit={submit}
        submitLabel="Reset password" pendingLabel="Resetting password…" />
    </>
  )
}
