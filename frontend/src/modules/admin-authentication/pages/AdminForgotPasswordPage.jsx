import { useNavigate } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { validateAdminIdentifier } from '../validation/adminLoginSchema.js'

const fields = [{ name: 'identifier', label: 'Username or email', autoComplete: 'username', maxLength: 254,
  inputProps: { autoCapitalize: 'none', spellCheck: false } }]

export default function AdminForgotPasswordPage() {
  const { requestRecovery } = useAdminAuth()
  const navigate = useNavigate()

  async function submit(values) {
    const result = await requestRecovery(values.identifier)
    if (result?.ok) navigate(adminPaths.verifyRecovery)
    return result?.form ? { form: result.form } : {}
  }

  return (
    <>
      <h1 tabIndex={-1} className="section-heading">Reset your password</h1>
      <p className="page-intro">Enter your administrator username or registered email. We will send a reset code to the account email if it exists.</p>
      <RegistrationForm fields={fields} validate={validateAdminIdentifier} onSubmit={submit}
        backTo={adminPaths.login} submitLabel="Send reset code" pendingLabel="Sending code…" />
    </>
  )
}
