import { useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import AdminAccountSetupForm from '../components/AdminAccountSetupForm.jsx'
import AdminSetupStepper from '../components/AdminSetupStepper.jsx'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'

export default function AdminAccountSetupPage() {
  const { state, completeSetup } = useAdminAuth()
  const navigate = useNavigate()
  const activation = state.activation
  const [finishing, setFinishing] = useState(false)

  if (state.status === 'authenticated') return <Navigate to={adminPaths.home} replace />
  if (finishing && !activation) return <p role="status">Opening administrator sign in…</p>
  if (!activation?.verified || !activation?.setupToken) {
    return <Navigate to={activation?.token ? adminPaths.activate + '?token=' + encodeURIComponent(activation.token) : adminPaths.login} replace />
  }

  async function submit(values) {
    setFinishing(true)
    const result = await completeSetup(values)
    if (result?.ok) navigate(adminPaths.login, { replace: true, state: { setupComplete: true } })
    else setFinishing(false)
    return result?.form || result?.username ? result : {}
  }

  return (
    <>
      <AdminSetupStepper step={2} />
      <h1 tabIndex={-1} className="section-heading">Create your administrator account</h1>
      <p className="page-intro">Accept your invitation and set up Admin Portal access. Existing customer accounts keep their customer credentials and memberships.</p>
      <AdminAccountSetupForm invitation={activation.invitation} onSubmit={submit} />
      <Link to={adminPaths.login} className="text-action mt-6 text-sm">Return to admin sign in</Link>
    </>
  )
}
