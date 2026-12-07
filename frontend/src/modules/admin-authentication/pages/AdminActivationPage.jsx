import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { adminPaths } from '../../../constants/routePaths.js'
import AdminSetupStepper from '../components/AdminSetupStepper.jsx'
import InvitationVerificationForm from '../components/InvitationVerificationForm.jsx'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'

export default function AdminActivationPage() {
  const { state, validateInvitation, verifyInvitation, resendInvitation } = useAdminAuth()
  const { search } = useLocation()
  const navigate = useNavigate()
  const token = new URLSearchParams(search).get('token')?.trim() ?? ''
  const [check, setCheck] = useState({ token, pending: Boolean(token), error: null })

  useEffect(() => {
    if (!token) return
    let active = true
    void validateInvitation(token).then(result => {
      if (active) setCheck({ token, pending: false, error: result?.form ?? null })
    })
    return () => { active = false }
  }, [token, validateInvitation])

  if (state.status === 'authenticated') return <Navigate to={adminPaths.home} replace />

  const activation = state.activation?.token === token ? state.activation : null
  const checking = Boolean(token) && (check.token !== token || check.pending)

  async function verify(code) {
    const result = await verifyInvitation(code)
    if (result?.ok) navigate(adminPaths.setup, { replace: true })
    return result
  }

  return (
    <>
      <AdminSetupStepper step={1} />
      <h1 tabIndex={-1} className="section-heading">Verify your invitation</h1>
      <p className="page-intro">Administrator access is issued by STOXA. Use the link and code sent to your invited email.</p>
      {!token && <div className="public-inset mt-6 rounded-card p-5 text-sm text-body">
        No invitation link was provided. Ask your Super Admin for an invitation or use the link in your email.
      </div>}
      {checking && <p role="status" className="mt-6 text-sm text-body">Checking invitation…</p>}
      {token && !checking && check.error && <p role="alert" className="field-error mt-6">{check.error}</p>}
      {activation && !checking && !check.error && <>
        <div className="public-inset mt-6 rounded-card px-4 py-3 text-sm sm:px-5">
          <p className="text-body">Invitation for</p>
          <p className="wrap-anywhere font-semibold text-heading">{activation.invitation.email}</p>
          <p className="mt-2 text-body">Assigned role: <span className="font-semibold text-heading">{activation.invitation.role.replaceAll('_', ' ')}</span></p>
        </div>
        <InvitationVerificationForm onVerify={verify} onResend={resendInvitation} />
      </>}
      <Link to={adminPaths.login} className="text-action mt-6 text-sm">Return to admin sign in</Link>
    </>
  )
}
