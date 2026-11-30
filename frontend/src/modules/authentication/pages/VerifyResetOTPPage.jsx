import { domAnimation, LazyMotion, useReducedMotion } from 'framer-motion'
import { isSitePreview, previewCode } from '../../onboarding-preview/previewConfig.js'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useOutletContext } from 'react-router-dom'
import FormError from '../../../components/forms/FormError.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import { passwordResetPaths } from '../../../constants/routePaths.js'
import OTPInput from '../components/OTPInput.jsx'
import OTPResendTimer, { formatCountdown, remainingSeconds } from '../components/OTPResendTimer.jsx'
import { otpLength } from '../validation/otpSchema.js'

export default function VerifyResetOTPPage() {
  const { email, challenge, proof, complete, pending, resend, verify } = useOutletContext()
  const [now, setNow] = useState(Date.now)
  const [code, setCode] = useState('')
  const [verifyError, setVerifyError] = useState(null)
  const [resendError, setResendError] = useState(null)
  const [resent, setResent] = useState(false)
  const form = useRef(null)
  const reduceMotion = useReducedMotion()

  useEffect(() => {
    if (!challenge) return
    const ticker = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(ticker)
  }, [challenge])

  if (complete) return <Navigate to={passwordResetPaths.success} replace />
  if (proof) return <Navigate to={passwordResetPaths.reset} replace />
  if (!challenge) return <Navigate to={passwordResetPaths.request} replace />

  const expiry = verifyError?.expired ? 0 : challenge.expiresAt
  const resendAt = Math.max(challenge.resendAt, resendError?.retryAt ?? 0)
  const verifyAt = verifyError?.retryAt ?? 0
  const expiresIn = remainingSeconds(expiry, now)
  const resendIn = remainingSeconds(resendAt, now)
  const verifyIn = remainingSeconds(verifyAt, now)

  function focusCode() {
    const input = form.current?.elements.namedItem('otp')
    input?.focus()
    input?.select()
  }

  async function checkCode(value) {
    const submittedAt = Date.now()
    if (pending || expiry <= submittedAt || verifyAt > submittedAt) return
    if (value.length !== otpLength) {
      setVerifyError({ error: 'Enter all six digits.' })
      focusCode()
      return
    }
    setVerifyError(null)
    const result = await verify(value)
    if (result?.error) {
      setVerifyError(result)
      focusCode()
    }
  }

  function changeCode(value) {
    if (value === code) return
    setCode(value)
    if (verifyError && !verifyError.expired) setVerifyError({ retryAt: verifyAt })
    if (value.length === otpLength) void checkCode(value)
  }

  async function useNewCode() {
    if (pending || resendAt > Date.now()) return
    setResent(false)
    const result = await resend()
    if (result?.error) setResendError(result)
    if (result?.ok) {
      setResendError(null)
      setVerifyError(null)
      setCode('')
      setNow(Date.now())
      setResent(true)
      focusCode()
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <h1 id="password-reset-title" tabIndex={-1} className="section-heading">Check your email</h1>
      <p className="page-intro wrap-anywhere">
        {isSitePreview ? <>Sample reset code <strong>{previewCode}</strong></> : (
          <>If a STOXA account uses <strong>{email}</strong>, you’ll receive a six-digit reset code.</>
        )}
      </p>
      <form ref={form} className="registration-form" noValidate aria-busy={Boolean(pending)}
        onSubmit={event => { event.preventDefault(); void checkCode(code) }}>
        <div className="public-inset rounded-card p-3 sm:p-5">
          <OTPInput code={code} onChange={changeCode} verifying={pending === 'verify'} readOnly={Boolean(pending)}
            invalid={Boolean(verifyError?.error)} reduceMotion={reduceMotion}
            describedBy={verifyError?.error ? 'reset-code-instructions reset-code-error' : 'reset-code-instructions'} />
          <p id="reset-code-instructions" className="mt-3 text-sm text-body" role="status">
            {pending === 'verify' ? 'Verifying your code…' : 'Enter or paste the six digits to verify your code.'}
          </p>
          {expiresIn > 0 ? (
            <p className="mt-2 text-sm text-body" role="timer">Code expires in {formatCountdown(expiresIn)}.</p>
          ) : <p className="mt-2 text-sm text-heading" role="status">Code expired. Request a new code.</p>}
          {verifyIn > 0 && <p className="mt-2 text-sm text-body" role="timer">Try again in {formatCountdown(verifyIn)}.</p>}
          <FormError id="reset-code-error" className="mt-2">{verifyError?.error}</FormError>
        </div>
        <div className="mt-4">
          <OTPResendTimer seconds={resendIn} pending={Boolean(pending)} isResending={pending === 'resend'} onResend={useNewCode} />
          <FormError className="mt-2">{resendError?.error}</FormError>
          {resent && <p className="mt-2 text-sm text-body" role="status">{isSitePreview ? 'The sample reset code is ready to use again.' : 'Check your email for a new reset code.'}</p>}
        </div>
        <StepNavigation backTo={pending ? undefined : passwordResetPaths.request}>
          <Button type="submit" disabled={Boolean(pending) || !expiresIn || verifyIn > 0}>
            {pending === 'verify' ? 'Verifying…' : 'Verify code'}
          </Button>
        </StepNavigation>
      </form>
    </LazyMotion>
  )
}
