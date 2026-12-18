import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import Input from '../../../../../components/ui/Input.jsx'
import { beginMfaEnrollment, verifyMfaEnrollment } from '../../../../security/services/mfaService.js'
import AccessWizard from '../../../components/shared/AccessWizard.jsx'

const STEPS = [
  { id: 'app', label: 'Get app', description: 'Install Google Authenticator, Authy, or Microsoft Authenticator on your device.' },
  { id: 'scan', label: 'Scan QR', description: 'Scan the QR code in your authenticator app or enter the setup key manually.' },
  { id: 'verify', label: 'Verify', description: 'Enter the 6-digit verification code from your authenticator app to complete enrolment.' },
]

export default function MFAEnrollmentPage({ basePath = '' }) {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [code, setCode] = useState('')
  const [secret, setSecret] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const securityPath = basePath ? `${basePath}/security` : '../..'
  const returnPath = basePath ? `${basePath}/security/mfa` : '..'

  useEffect(() => {
    if (step !== 1 || secret) return
    beginMfaEnrollment()
      .then(data => setSecret(data?.secret || ''))
      .catch(() => setSecret(''))
  }, [step, secret])

  async function handleContinue() {
    setError('')
    if (step < STEPS.length - 1) {
      setStep(step + 1)
      return
    }
    if (!/^\d{6}$/.test(code.trim())) {
      setError('Enter the 6-digit verification code from your authenticator app.')
      return
    }
    setBusy(true)
    try {
      await verifyMfaEnrollment(code.trim())
      navigate(returnPath)
    } catch (err) {
      setError(
        err?.unavailable
          ? 'MFA enrolment requires the backend security service to be enabled for this environment.'
          : err?.message || 'Could not verify the code.'
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <AccessWizard
      breadcrumbs={[
        { label: 'Access', to: basePath || '../../..' },
        { label: 'Security', to: securityPath },
        { label: 'MFA', to: returnPath },
        { label: 'Set up MFA' },
      ]}
      eyebrow="Security"
      title="Set up MFA"
      description="Register your authenticator app to add multi-factor authentication to your account."
      steps={STEPS}
      step={step}
      onStepChange={setStep}
      onBack={step > 0 ? () => { setError(''); setStep(step - 1) } : undefined}
      onCancel={() => navigate(returnPath)}
      onContinue={handleContinue}
      continueLabel={step === STEPS.length - 1 ? 'Verify & enable' : 'Next Step'}
      busy={busy}
      final={step === STEPS.length - 1}
    >
      {step === 0 && (
        <div className="space-y-3 text-sm text-body">
          <p className="font-medium text-heading">Install an authenticator application</p>
          <p>
            Download a TOTP-compatible authenticator app (such as Google Authenticator, Authy, or Microsoft Authenticator) before continuing to device registration.
          </p>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <div className="public-inset inline-block rounded-card p-4">
            <svg width="160" height="160" viewBox="0 0 200 200" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
              <rect width="200" height="200" fill="#fff" />
              <rect x="20" y="20" width="20" height="20" fill="#000" />
              <rect x="160" y="20" width="20" height="20" fill="#000" />
              <rect x="20" y="160" width="20" height="20" fill="#000" />
              <rect x="60" y="60" width="20" height="20" fill="#000" />
              <rect x="100" y="60" width="20" height="20" fill="#000" />
              <rect x="140" y="60" width="20" height="20" fill="#000" />
              <rect x="60" y="100" width="20" height="20" fill="#000" />
              <rect x="140" y="100" width="20" height="20" fill="#000" />
              <rect x="60" y="140" width="20" height="20" fill="#000" />
              <rect x="100" y="140" width="20" height="20" fill="#000" />
              <rect x="140" y="140" width="20" height="20" fill="#000" />
            </svg>
          </div>
          {secret ? (
            <p className="text-xs text-heading">
              Manual setup key: <code className="rounded bg-surface px-2 py-0.5 font-mono">{secret}</code>
            </p>
          ) : (
            <p className="text-xs text-body">
              Live secret provisioning activates when the MFA security endpoint is connected.
            </p>
          )}
        </div>
      )}

      {step === 2 && (
        <div className="max-w-sm space-y-3">
          <Input
            label="Verification code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            placeholder="000000"
            value={code}
            onChange={e => { setCode(e.target.value); setError('') }}
          />
          <p className="text-xs text-body">Enter any 6 digits in Demo Mode, or the code from your authenticator app.</p>
          <ErrorMessage>{error}</ErrorMessage>
        </div>
      )}
    </AccessWizard>
  )
}
