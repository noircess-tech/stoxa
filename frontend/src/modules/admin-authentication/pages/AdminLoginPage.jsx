import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import AdminLoginForm from '../components/AdminLoginForm.jsx'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'
import { preferredWorkspaceLanding } from '../../workspace/utils/landingPreference.js'

function destination(adminId, from) {
  if (typeof from === 'string' && (from === adminPaths.home || from.startsWith('/admin/')) &&
      !/^\/admin\/(?:login|activate|setup|forgot-password|verify-recovery|reset-password)(?:\/|$)/.test(from)) {
    return from
  }
  return preferredWorkspaceLanding(adminId ? `stoxa:admin:appearance:${adminId}` : null, adminPaths.home)
}

export default function AdminLoginPage() {
  const { state, login } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()

  if (state.status === 'authenticated') {
    return <Navigate to={destination(state.adminId, location.state?.from)} replace />
  }

  async function submit(values) {
    const result = await login(values)
    if (result?.ok) navigate(destination(result.adminId, location.state?.from), { replace: true })
    return result?.form ? { form: result.form } : {}
  }

  return (
    <>
      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-accent">Platform administration</p>
      <h1 tabIndex={-1} className="section-heading mt-3">Sign in to the Admin Portal</h1>
      <p className="page-intro">Use your administrator username or registered email and password.</p>
      {location.state?.setupComplete && <p role="status" className="success-note mt-5">Your administrator account is active. Sign in to continue.</p>}
      {location.state?.resetComplete && <p role="status" className="success-note mt-5">Your password has been reset. Sign in with your new password.</p>}
      <AdminLoginForm onSubmit={submit} />
      <p className="mt-6 text-sm text-body">First time here? Open the invitation link sent to your email.</p>
      {state.status === 'error' && <p role="status" className="mt-3 text-sm text-body">Session check unavailable. You can still try to sign in.</p>}
    </>
  )
}
