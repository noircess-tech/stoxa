import { useState } from 'react'
import { useReducedMotion } from 'framer-motion'
import FormError from '../../../components/forms/FormError.jsx'
import Button from '../../../components/ui/Button.jsx'
import OTPInput from '../../authentication/components/OTPInput.jsx'
import { otpLength } from '../../authentication/validation/otpSchema.js'

export default function InvitationVerificationForm({ onVerify, onResend }) {
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(null)
  const [error, setError] = useState(null)
  const [notice, setNotice] = useState(null)
  const reduceMotion = useReducedMotion()

  async function submit(event) {
    event.preventDefault()
    if (pending) return
    if (code.length !== otpLength) {
      setError('Enter all six digits.')
      return
    }
    setPending('verify')
    setError(null)
    const result = await onVerify(code)
    if (result?.form) setError(result.form)
    setPending(null)
  }

  async function resend() {
    if (pending) return
    setPending('resend')
    setError(null)
    setNotice(null)
    const result = await onResend()
    if (result?.form) setError(result.form)
    else if (result?.ok) setNotice('A new code has been sent to your invitation email.')
    setPending(null)
  }

  return (
    <form className="registration-form" noValidate aria-busy={Boolean(pending)} onSubmit={submit}>
      <div className="public-inset rounded-card p-4 sm:p-5">
        <OTPInput code={code} onChange={value => { setCode(value); setError(null) }}
          readOnly={Boolean(pending)} verifying={pending === 'verify'} reduceMotion={reduceMotion}
          invalid={Boolean(error)} describedBy={error ? 'admin-invitation-error' : undefined} />
        <p className="mt-3 text-sm text-body">Enter the six-digit code from your administrator invitation.</p>
        <FormError id="admin-invitation-error" className="mt-3">{error}</FormError>
        {notice && <p className="mt-3 text-sm text-heading" role="status">{notice}</p>}
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <button type="button" className="text-action text-sm disabled:opacity-60" disabled={Boolean(pending)} onClick={resend}>
          {pending === 'resend' ? 'Sending…' : 'Send a new code'}
        </button>
        <Button type="submit" disabled={Boolean(pending)}>
          {pending === 'verify' ? 'Verifying…' : 'Verify invitation'}
        </Button>
      </div>
    </form>
  )
}
