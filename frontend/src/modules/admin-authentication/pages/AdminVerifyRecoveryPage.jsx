import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import { Navigate, useNavigate } from 'react-router-dom'
import FormError from '../../../components/forms/FormError.jsx'
import Button from '../../../components/ui/Button.jsx'
import { adminPaths } from '../../../constants/routePaths.js'
import OTPInput from '../../authentication/components/OTPInput.jsx'
import { otpLength } from '../../authentication/validation/otpSchema.js'
import { useAdminAuth } from '../context/AdminAuthContext.jsx'

export default function AdminVerifyRecoveryPage() {
  const { state, verifyRecovery, resendRecovery } = useAdminAuth()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const recovery = state.recovery

  if (!recovery?.challengeId) return <Navigate to={adminPaths.forgotPassword} replace />
  if (recovery.resetToken) return <Navigate to={adminPaths.resetPassword} replace />

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    if (code.length !== otpLength) { setError('Enter all six digits.'); return }
    setError(null)
    setPending('verify')
    const result = await verifyRecovery(code)
    setPending(null)
    if (result?.form) setError(result.form)
    if (result?.ok) navigate(adminPaths.resetPassword)
  }

  async function resend() {
    if (pending) return
    setPending('resend')
    setError(null)
    setNotice(null)
    const result = await resendRecovery()
    setPending(null)
    if (result?.form) setError(result.form)
    if (result?.ok) { setCode(''); setNotice('If this account exists, a new code has been sent.') }
  }

  return (
    <>
      <h1 tabIndex={-1} className="section-heading">Check your email</h1>
      <p className="page-intro">If an administrator account matches your details, a six-digit reset code has been sent to its email.</p>
      <form className="registration-form" noValidate aria-busy={Boolean(pending)} onSubmit={submit}>
        <div className="public-inset rounded-card p-4 sm:p-5">
          <OTPInput code={code} onChange={value => { setCode(value); setError(null) }}
            readOnly={Boolean(pending)} verifying={pending === 'verify'} reduceMotion={reduceMotion}
            invalid={Boolean(error)} describedBy={error ? 'admin-recovery-error' : undefined} />
          <FormError id="admin-recovery-error" className="mt-3">{error}</FormError>
          {notice && <p role="status" className="mt-3 text-sm text-heading">{notice}</p>}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          <button type="button" className="text-action text-sm disabled:opacity-60" disabled={Boolean(pending)} onClick={resend}>
            {pending === 'resend' ? 'Sending…' : 'Send a new code'}
          </button>
          <Button type="submit" disabled={Boolean(pending)}>{pending === 'verify' ? 'Verifying…' : 'Verify code'}</Button>
        </div>
      </form>
    </>
  )
}
