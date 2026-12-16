import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, ShieldCheck, HelpCircle } from 'lucide-react'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import Button from '../../../../../components/ui/Button.jsx'

export default function MFAEnrollmentPage({ basePath = '' }) {
  const [step, setStep] = useState(1)

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Set up MFA"
        description="Register your authenticator app to add multi-factor authentication to your account."
      />

      <section className="access-section space-y-4">
        {/* Progress steps */}
        <div className="flex items-center gap-4 border-b border-[var(--color-access-border)] pb-4">
          {[1, 2, 3].forEach(s => {})}
          <div className="flex items-center gap-2 text-xs font-medium">
            <div className={`flex items-center justify-center size-6 rounded-full ${step >= 1 ? 'bg-[var(--color-access-blue)] text-[var(--color-access-on-blue)]' : 'bg-[var(--color-access-surface)] text-[var(--color-access-body)]'} border border-transparent`}>
              {step >= 1 ? '1' : <span className="text-[var(--color-access-muted)]">1</span>}
            </div>
            <span className={`text-[var(--color-access-heading)] font-medium`}>Get app</span>
          </div>
          <span className="text-[var(--color-access-muted)]">›</span>
          <div className="flex items-center justify-center size-6 rounded-full border border-[var(--color-access-border)] text-[var(--color-access-body)]">
            2
          </div>
          <span className="text-[var(--color-access-muted)] text-xs font-medium">Scan QR</span>
          <span className="text-[var(--color-access-muted)]">›</span>
          <div className="flex items-center justify-center size-6 rounded-full border border-[var(--color-access-border)] text-[var(--color-access-body)]">
            3
          </div>
          <span className="text-[var(--color-access-muted)] text-xs font-medium">Verify</span>
        </div>

        <div className="access-section-body">
          {step === 1 && (
            <>
              <div className="text-center space-y-4">
                <Smartphone size={48} className="mx-auto text-[var(--color-access-blue)]" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-[var(--color-access-heading)]">Install an authenticator app</h3>
                <p className="text-sm text-[var(--color-access-body)]">Download an authenticator app such as Google Authenticator, Authy, or Microsoft Authenticator on your device.</p>
              </div>
              <div className="pt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Link to={`${basePath}/security/mfa`} className="access-action-btn access-action-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                  <span>Cancel</span>
                </Link>
                <Button onClick={() => setStep(2)} className="access-action-btn access-action-btn is-primary w-full sm:w-auto">
                  <span>Continue</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 14 14-14 14M19 12H5" /></svg>
                </Button>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="text-center space-y-4">
                <ShieldCheck size={48} className="mx-auto text-[var(--color-access-blue)]" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-[var(--color-access-heading)]">Scan the QR code</h3>
                <p className="text-sm text-[var(--color-access-body)]">Open your authenticator app and scan the QR code below, or enter the setup key manually.</p>
              </div>

              <div className="flex flex-col items-center gap-4">
                <div className="p-4 border border-[var(--color-access-border)] rounded-[var(--color-access-radius-lg)] bg-[var(--color-access-panel)]">
                  <div className="flex justify-center">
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
                </div>
                <div className="access-field">
                  <label className="access-field-label">Setup key</label>
                  <input className="access-field-input" type="text" defaultValue="JBSWY3DPEHPK3PXP" readOnly />
                  <p className="access-field-hint">Enter this key manually if you cannot scan the QR code.</p>
                </div>
              </div>

              <div className="pt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Link to={`${basePath}/security/mfa`} className="access-action-btn access-action-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                  <span>Cancel</span>
                </Link>
                <Button onClick={() => setStep(3)} className="access-action-btn access-action-btn is-primary w-full sm:w-auto">
                  <span>Continue</span>
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m5 12 14 14-14 14M19 12H5" /></svg>
                </Button>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="text-center space-y-4">
                <HelpCircle size={48} className="mx-auto text-[var(--color-access-blue)]" aria-hidden="true" />
                <h3 className="text-lg font-semibold text-[var(--color-access-heading)]">Verify your code</h3>
                <p className="text-sm text-[var(--color-access-body)]">Enter the 6-digit code from your authenticator app to complete enrolment.</p>
              </div>

              <div className="access-field">
                <label className="access-field-label">Verification code</label>
                <input className="access-field-input" type="text" maxLength="6" placeholder="000000" />
                <p className="access-field-hint">Codes expire every 30 seconds.</p>
              </div>

              <div className="pt-4 flex flex-col gap-2 sm:flex-row sm:justify-end">
                <Link to={`${basePath}/security/mfa`} className="access-action-btn access-action-btn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M12 19l-7-7 7-7" /></svg>
                  <span>Cancel</span>
                </Link>
                <Button className="access-action-btn access-action-btn is-primary w-full sm:w-auto">
                  <span>Verify &amp; enable</span>
                </Button>
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  )
}
