import { Shield } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import { disableMfa, getMfaStatus } from '../../../../security/services/mfaService.js'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import AccessOverviewCard from '../../../components/shared/AccessOverviewCard.jsx'
import AccessSectionCard from '../../../components/shared/AccessSectionCard.jsx'

export default function MFAOverviewPage({ basePath = '' }) {
  const [status, setStatus] = useState(null)
  const [loading, setLoading] = useState(true)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(() => {
    setLoading(true)
    setError('')
    getMfaStatus()
      .then(data => setStatus(data))
      .catch(() => setStatus({ available: false, enrolled: false, method: 'TOTP', recoveryCodesCount: 0 }))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => { load() }, [load])

  async function onDisable() {
    setBusy(true)
    setError('')
    try {
      await disableMfa()
      load()
    } catch (err) {
      setError(err.message || 'Could not disable MFA.')
    } finally {
      setBusy(false)
    }
  }

  const securityPath = basePath ? `${basePath}/security` : '..'
  const enrollPath = basePath ? `${basePath}/security/mfa/enroll` : 'enroll'
  const recoveryPath = basePath ? `${basePath}/security/mfa/recovery` : 'recovery'

  const metrics = [
    { label: 'MFA enrolment', value: loading ? '—' : status?.enrolled ? 'Enrolled' : 'Not enrolled' },
    { label: 'Recovery codes', value: loading ? '—' : status?.recoveryCodesCount ?? 0 },
    { label: 'Method', value: loading ? '—' : status?.enrolled ? (status?.method || 'TOTP') : '—' },
  ]

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../..' },
          { label: 'Security', to: securityPath },
          { label: 'Multi-factor authentication' },
        ]}
        title="Multi-factor authentication"
        description="Add a second verification step using an authenticator app to protect your account."
        action={
          status?.enrolled ? (
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" to={recoveryPath}>Recovery codes</Button>
              <Button variant="outline" onClick={onDisable} disabled={busy}>
                {busy ? 'Disabling...' : 'Disable MFA'}
              </Button>
            </div>
          ) : (
            <Button to={enrollPath}>Set up MFA</Button>
          )
        }
      />

      <AccessOverviewCard title="MFA status" metrics={metrics} loading={loading} loadingLabel="Loading MFA status…" />

      <ErrorMessage>{error}</ErrorMessage>

      <AccessSectionCard
        title={status?.enrolled ? 'Authenticator app active' : 'MFA setup'}
        description={
          status?.enrolled
            ? 'Your account requires a verification code from your authenticator app during sign-in.'
            : 'Enrol in multi-factor authentication to protect your organisation credentials.'
        }
      >
        <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="workspace-tile grid size-11 shrink-0 place-items-center rounded-xl text-heading">
              <Shield size={20} aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-heading">
                {status?.enrolled ? 'Authenticator app connected (TOTP)' : 'Authenticator app not configured'}
              </p>
              <p className="mt-1 text-xs text-body">
                {status?.enrolled
                  ? `Backup recovery codes available: ${status.recoveryCodesCount ?? 0}. Keep them in a safe location.`
                  : 'Compatible with Google Authenticator, Authy, and Microsoft Authenticator.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            {!status?.enrolled ? (
              <Button to={enrollPath}>Enrol authenticator</Button>
            ) : (
              <Button variant="outline" to={recoveryPath}>View recovery codes</Button>
            )}
          </div>
        </div>
      </AccessSectionCard>
    </div>
  )
}
