import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { registrationPaths } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'

export default function VerifyEmail() {
  const { state, verifyEmail, resend } = useRegistration()
  const navigate = useNavigate()
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  function submit(event) {
    event.preventDefault()
    if (state.emailVerified) {
      navigate(registrationPaths.organisation)
      return
    }
    const errors = verifyEmail(code)
    if (errors.code) setError(errors.code)
    else navigate(registrationPaths.organisation)
  }

  function useNewCode() {
    const errors = resend()
    setCode('')
    setError(errors.code ?? '')
    setNotice(errors.code ? '' : 'A new preview code is ready.')
  }

  return (
    <>
      <h1>Verify your email</h1>
      <p className="page-intro">Confirm the address you entered. <strong>{state.account.email}</strong></p>
      <form onSubmit={submit} className="registration-form" noValidate>
        {state.emailVerified ? (
          <p className="success-note" role="status">Email verified in this preview.</p>
        ) : (
          <>
            <div className="code-preview">
              <span>Preview verification code</span>
              <strong>{state.challenge.code}</strong>
              <p>Use this code to try out verification.</p>
            </div>
            <div className="registration-field verification-field">
              <label htmlFor="verification-code">Six-digit code</label>
              <input id="verification-code" inputMode="numeric" autoComplete="one-time-code"
                maxLength={6} value={code} aria-invalid={Boolean(error)}
                aria-describedby={error ? 'verification-error' : undefined}
                onChange={event => {
                  setCode(event.target.value.replace(/\D/g, ''))
                  setError('')
                }} />
              {error && <p id="verification-error" className="field-error" role="alert">{error}</p>}
            </div>
            <button className="text-action" type="button" onClick={useNewCode}>Get a new preview code</button>
            {notice && <p className="preview-note" role="status">{notice}</p>}
          </>
        )}
        <div className="registration-actions">
          <Link className="secondary-action" to={registrationPaths.account}>Back</Link>
          <button className="primary-action" type="submit">
            {state.emailVerified ? 'Continue to organisation' : 'Verify email'}
          </button>
        </div>
      </form>
    </>
  )
}
