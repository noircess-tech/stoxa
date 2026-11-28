import { AnimatePresence, LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { isOnboardingPreview, previewCode } from '../../onboarding-preview/previewConfig.js'
import AuthErrorMessage from '../components/AuthErrorMessage.jsx'
import AuthSuccessMessage from '../components/AuthSuccessMessage.jsx'
import OTPInput from '../components/OTPInput.jsx'
import OTPResendTimer, { formatCountdown } from '../components/OTPResendTimer.jsx'
import { useVerifyEmail } from '../hooks/useVerifyEmail.js'

export default function VerifyEmail({ preferredPlan }) {
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const form = useRef(null)
  const { account, emailVerified, code, codeError, resendError, notice, pending, expiresIn, resendIn, verifyIn,
    moveAfterVerification, changeCode, checkCode, resendCode } = useVerifyEmail(focusCode)
  const organisationPath = withPreferredPlan(registrationPaths.organisation, preferredPlan?.code)
  const accountPath = withPreferredPlan(registrationPaths.account, preferredPlan?.code)
  const motion = { duration: reduceMotion ? 0 : 0.25, ease: 'easeOut' }
  const appear = reduceMotion ? false : { opacity: 0, y: 8 }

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

  function submit(event) {
    event.preventDefault()
    void checkCode(code)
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
            <>We sent a six-digit code to <strong className="text-heading">{account.email}</strong>.</>
          )}
        </p>

        <AnimatePresence mode="wait" initial={false}>
          {emailVerified ? (
            <m.div key="verified" initial={appear} animate={{ opacity: 1, y: 0 }} transition={motion}
              className="registration-form">
              <AuthSuccessMessage title="Email verified" motion={motion} reduceMotion={reduceMotion}>
                You can now register your organisation.
              </AuthSuccessMessage>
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
                <AuthErrorMessage id="verification-error" motion={motion} appear={appear}>{codeError}</AuthErrorMessage>
              </div>

              <div className="mt-4">
                <OTPResendTimer seconds={resendIn} pending={Boolean(pending)} isResending={pending === 'resend'} onResend={resendCode} />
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
