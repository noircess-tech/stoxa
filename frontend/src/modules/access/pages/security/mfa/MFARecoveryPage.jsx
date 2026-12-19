import { KeyRound } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import SuccessMessage from '../../../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import { getMfaStatus, regenerateRecoveryCodes } from '../../../../security/services/mfaService.js'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import AccessSectionCard from '../../../components/shared/AccessSectionCard.jsx'

export default function MFARecoveryPage({ basePath = '' }) {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    getMfaStatus()
      .then(data => setStatus(data))
      .catch(() => setStatus({ enrolled: false, recoveryCodes: [] }))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function onRegenerate() {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      const result = await regenerateRecoveryCodes()
      setStatus(prev => ({
        ...prev,
        enrolled: true,
        recoveryCodes: result?.recoveryCodes || [],
        recoveryCodesCount: (result?.recoveryCodes || []).length,
      }))
      setNotice('New single-use recovery codes generated.')
    } catch (err) {
      setError(
        err?.unavailable
          ? 'Recovery code regeneration requires backend MFA support.'
          : err?.message || 'Could not regenerate recovery codes.'
      )
    } finally {
      setBusy(false)
    }
  }

  const securityPath = basePath ? `${basePath}/security` : '../..'
  const mfaPath = basePath ? `${basePath}/security/mfa` : '..'
  const codes = Array.isArray(status?.recoveryCodes) ? status.recoveryCodes : []

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../../..' },
          { label: 'Security', to: securityPath },
          { label: 'MFA', to: mfaPath },
          { label: 'Recovery codes' },
        ]}
        title="Recovery codes"
        description="Generate and store single-use recovery codes to regain access if your authenticator device is lost."
        action={
          <Button variant="outline" onClick={onRegenerate} disabled={loading || busy}>
            {busy ? 'Generating...' : 'Generate new codes'}
          </Button>
        }
      />

      <ErrorMessage>{error}</ErrorMessage>
      <SuccessMessage>{notice}</SuccessMessage>

      <AccessSectionCard
        title="Backup recovery codes"
        description="Each code can be used once to sign in if you cannot access your authenticator application."
      >
        {codes.length > 0 ? (
          <ul className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            {codes.map(code => (
              <li
                key={code}
                className="rounded-control border border-[var(--workspace-divider)] bg-surface px-3.5 py-2.5 text-center font-mono text-sm font-medium text-heading"
              >
                {code}
              </li>
            ))}
          </ul>
        ) : (
          <div className="access-empty-state">
            <KeyRound size={40} className="access-empty-icon" aria-hidden="true" />
            <h3 className="access-empty-title">No recovery codes generated</h3>
            <p className="access-empty-description">
              Recovery codes are generated when multi-factor authentication is enrolled or regenerated above.
            </p>
          </div>
        )}
      </AccessSectionCard>
    </div>
  )
}
