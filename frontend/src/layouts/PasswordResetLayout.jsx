import { Outlet } from 'react-router-dom'
import { usePasswordReset } from '../modules/authentication/hooks/usePasswordReset.js'
import AuthLayout from './AuthLayout.jsx'

export default function PasswordResetLayout() {
  const recovery = usePasswordReset()

  return (
    <AuthLayout>
      <section aria-labelledby="password-reset-title"
        className="public-glass mx-auto max-w-xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)] sm:rounded-panel">
        <Outlet context={recovery} />
      </section>
    </AuthLayout>
  )
}
