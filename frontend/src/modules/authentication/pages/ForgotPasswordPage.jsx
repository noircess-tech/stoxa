import { useNavigate, useOutletContext } from 'react-router-dom'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { passwordResetPaths, publicPaths } from '../../../constants/routePaths.js'

const emailField = [{ name: 'email', label: 'Registered email', type: 'email', autoComplete: 'email', maxLength: 254 }]

function validateEmail({ email = '' }) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ? {} : { email: 'Enter a valid email address.' }
}

export default function ForgotPasswordPage() {
  const { email, begin } = useOutletContext()
  const navigate = useNavigate()

  async function submit(values) {
    const result = await begin(values.email)
    if (result?.ok) navigate(passwordResetPaths.verify)
    return result?.error ? { form: result.error } : {}
  }

  return (
    <>
      <h1 id="password-reset-title" tabIndex={-1} className="section-heading">Forgot your password?</h1>
      <p className="page-intro">Enter the email address associated with your STOXA account.</p>
      <RegistrationForm fields={emailField} initialValues={{ email }} validate={validateEmail} onSubmit={submit}
        backTo={publicPaths.signIn} submitLabel="Send reset code" pendingLabel="Sending code…" />
    </>
  )
}
