import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { isOnboardingPreview, previewCode } from '../../onboarding-preview/previewConfig.js'
import OTPInput from '../components/OTPInput.jsx'
import OTPResendTimer, { formatCountdown, remainingSeconds } from '../components/OTPResendTimer.jsx'
import { otpLength } from '../validation/otpSchema.js'

export default function VerifyEmail({ preferredPlan }) {
  const { state, verifyEmail, resend } = useAuth()
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const form = useRef(null)
  const requestPending = useRef(false)
  const verificationComplete = useRef(false)
  const [code, setCode] = useState('')
  const [now, setNow] = useState(Date.now)
  const [codeError, setCodeError] = useState('')
  const [resendError, setResendError] = useState('')
  const [notice, setNotice] = useState('')
  const [pending, setPending] = useState(null)
  const [verifyRetryAt, setVerifyRetryAt] = useState(0)
  const [resendRetryAt, setResendRetryAt] = useState(0)
  const [moveAfterVerification, setMoveAfterVerification] = useState(false)

  const { challenge, emailVerified } = state
  const organisationPath = withPreferredPlan(registrationPaths.organisation, preferredPlan?.code)
  const accountPath = withPreferredPlan(registrationPaths.account, preferredPlan?.code)
  const resendAt = Math.max(challenge.resendAt ?? 0, resendRetryAt)
  const expiresIn = remainingSeconds(challenge.expiresAt, now)
  const resendIn = remainingSeconds(resendAt, now)
  const verifyIn = remainingSeconds(verifyRetryAt, now)
  const motion = { duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }
  const appear = reduceMotion ? false : { opacity: 0, y: 8 }

  useEffect(() => {
    if (emailVerified) return
    const ticker = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(ticker)
  }, [emailVerified])

  useEffect(() => {
    if (!emailVerified || !moveAfterVerification) return
    const redirect = window.setTimeout(() => navigate(organisationPath, { replace: true }), 950)
    return () => window.clearTimeout(redirect)
  }, [emailVerified, moveAfterVerification, navigate, organisationPath])

  function focusCode() {
    const input = form.current?.elements.namedItem('otp')
    input?.focus()
    input?.select()
  }

  async function runRequest(action, request) {
    if (requestPending.current || verificationComplete.current) return null
    requestPending.current = true
    setPending(action)
    setCodeError('')
    setResendError('')
    setNotice('')

    try {
      return await request()
    } finally {
      requestPending.current = false
      setPending(null)
      setNow(Date.now())
    }
  }

  async function checkCode(value) {
    const submittedAt = Date.now()
    if (requestPending.current || verificationComplete.current ||
        challenge.expiresAt <= submittedAt || verifyRetryAt > submittedAt) return

    if (value.length !== otpLength) {
      setCodeError('Enter all six digits.')
      focusCode()
      return
    }

    const result = await runRequest('verify', () => verifyEmail(value))
    if (!result) return
    if (result.code) {
      setCodeError(result.code)
      setVerifyRetryAt(result.retryAt ?? 0)
      focusCode()
    } else {
      verificationComplete.current = true
      setMoveAfterVerification(true)
    }
  }

  function changeCode(value) {
    if (value === code) return
    setCode(value)
    setCodeError('')
    if (value.length === otpLength) void checkCode(value)
  }

  function submit(event) {
    event.preventDefault()
    void checkCode(code)
  }

  async function useNewCode() {
    if (resendAt > Date.now()) return
    const result = await runRequest('resend', resend)
    if (!result) return
    if (result.code) {
      setResendError(result.code)
      setResendRetryAt(result.retryAt ?? 0)
    } else {
      setCode('')
      setResendRetryAt(0)
      setNotice(isOnboardingPreview ? 'The sample code is ready to use again.' : 'A new code was sent to your email address.')
      focusCode()
    }
  }

  return (
    <LazyMotion features={domAnimation}>
      <m.div initial={appear} animate={{ opacity: 1, y: 0 }} transition={motion}>
        <div aria-hidden="true" className="public-raised mb-4 grid size-12 place-items-center rounded-control text-heading">
          <svg className="size-6" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"
            strokeLinecap="round" strokeLinejoin="round">
            <rect x="3" y="5" width="18" height="14" rx="3" />
            <path d="m4 8 8 5 8-5" />
          </svg>
        </div>
        <h1 tabIndex={-1}>Verify your email</h1>
        <p className="page-intro wrap-anywhere">
          {emailVerified ? 'Your email address is confirmed.' : isOnboardingPreview ? (
            <>Enter the sample verification code <strong className="text-heading">{previewCode}</strong>.</>
          ) : (
            <>We sent a six-digit code to <strong className="text-heading">{state.account.email}</strong>.</>
          )}
        </p>

        <AnimatePresence mode="wait" initial={false}>
          {emailVerified ? (
            <m.div key="verified" initial={appear} animate={{ opacity: 1, y: 0 }} transition={motion}
              className="registration-form">
              <div className="public-inset flex items-center gap-4 rounded-card p-4 sm:p-5" role="status">
                <m.span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-on-accent"
                  initial={reduceMotion ? false : { scale: 0.85 }} animate={{ scale: 1 }} transition={motion} aria-hidden="true">
                  <svg className="size-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                    strokeLinecap="round" strokeLinejoin="round">
                    <path d="m5 12 4 4L19 6" />
                  </svg>
                </m.span>
                <div>
                  <h2 className="font-bold text-heading">Email verified</h2>
                  <p className="mt-1 text-sm text-body">You can now register your organisation.</p>
                </div>
              </div>
              <div className="registration-actions justify-end">
                <Link to={organisationPath} className="public-action public-action-primary">Continue to organisation</Link>
              </div>
            </m.div>
          ) : (
            <m.form key="code" ref={form} className="registration-form" noValidate aria-busy={Boolean(pending)}
              onSubmit={submit} exit={{ opacity: 0 }} transition={motion}>
              <div className="public-inset rounded-card p-3 sm:p-5">
                <OTPInput code={code} onChange={changeCode} verifying={pending === 'verify'}
                  readOnly={Boolean(pending)} invalid={Boolean(codeError)} reduceMotion={reduceMotion}
                  describedBy={codeError ? 'otp-instructions verification-error' : 'otp-instructions'} />
                <p id="otp-instructions" className="mt-3 text-sm leading-relaxed text-body" role="status">
                  {pending === 'verify' ? 'Verifying your code…' :
                    'Use autofill if available, or enter or paste the six digits to verify automatically.'}
                </p>
                <div className="mt-3 text-sm font-semibold text-heading">
                  {expiresIn > 0 ? (
                    <span role="timer">Code expires in <span className="tabular-nums">{formatCountdown(expiresIn)}</span></span>
                  ) : (
                    <span role="status">Code expired. Request a new code.</span>
                  )}
                </div>
                {verifyIn > 0 && <p role="timer" className="mt-2 text-sm text-body">Try verifying again in {formatCountdown(verifyIn)}.</p>}
                <AnimatePresence initial={false}>
                  {codeError && (
                    <m.p id="verification-error" role="alert" className="field-error mt-2"
                      initial={appear} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={motion}>
                      {codeError}
                    </m.p>
                  )}
                </AnimatePresence>
              </div>

              <div className="mt-4">
                <OTPResendTimer seconds={resendIn} pending={Boolean(pending)} isResending={pending === 'resend'} onResend={useNewCode} />
                {resendError && <p className="field-error mt-1" role="alert">{resendError}</p>}
                {notice && <m.p className="success-note" role="status" initial={appear}
                  animate={{ opacity: 1, y: 0 }} transition={motion}>{notice}</m.p>}
              </div>

              <div className="registration-actions flex-wrap">
                <Link className="public-action public-action-secondary" to={accountPath}>Back</Link>
                <button className="public-action public-action-primary cursor-pointer disabled:cursor-default disabled:opacity-60"
                  type="submit" disabled={Boolean(pending) || expiresIn === 0 || verifyIn > 0}>
                  {pending === 'verify' ? 'Verifying…' : 'Verify email'}
                </button>
              </div>
            </m.form>
          )}
        </AnimatePresence>
      </m.div>
    </LazyMotion>
  )
}
