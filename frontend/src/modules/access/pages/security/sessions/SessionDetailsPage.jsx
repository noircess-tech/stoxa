import { Smartphone } from 'lucide-react'
import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import { useAuth } from '../../../../../context/AuthContext.jsx'
import { getSession, revokeSession } from '../../../../security/services/sessionService.js'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../../components/shared/AccessPageState.jsx'
import AccessSectionCard from '../../../components/shared/AccessSectionCard.jsx'
import { useAccessResource } from '../../../hooks/useAccessResource.js'
import { formatDateTime } from '../../../utils/accessFormatters.js'

export default function SessionDetailsPage({ basePath = '' }) {
  const { sessionId } = useParams()
  const navigate = useNavigate()
  const { state } = useAuth()
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState('')

  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => getSession(sessionId, { signal }),
    [sessionId]
  )
  const session = data?.session || data

  const securityPath = basePath ? `${basePath}/security` : '../..'
  const sessionsPath = basePath ? `${basePath}/security/sessions` : '..'

  async function onRevoke() {
    if (!session || session.current || !state?.csrfToken) return
    setBusy(true)
    setActionError('')
    try {
      await revokeSession(session.id, { csrfToken: state.csrfToken })
      navigate(sessionsPath)
    } catch (err) {
      setActionError(err.message || 'We could not end that session.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../../..' },
          { label: 'Security', to: securityPath },
          { label: 'Sessions', to: sessionsPath },
          { label: session?.deviceName || 'Session details' },
        ]}
        title="Session details"
        description="Review device metadata, timestamps, and revocation controls for this signed-in session."
        action={
          <Button variant="outline" to={sessionsPath}>
            All sessions
          </Button>
        }
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && !session}
        emptyTitle="Session not found"
        emptyDescription="This session record is no longer available."
      />
      <ErrorMessage>{actionError}</ErrorMessage>

      {session && (
        <AccessSectionCard
          title={session.deviceName || session.userAgent || 'Signed-in device'}
          description={session.browser && session.os ? `${session.browser} on ${session.os}` : 'Authenticated browser or mobile device.'}
          actions={
            <div className="flex flex-wrap items-center gap-2">
              <span className={`access-badge ${session.revokedAt && !session.current ? 'access-badge-inactive' : 'access-badge-active'}`}>
                {session.current ? 'This device' : session.revokedAt ? 'Ended' : 'Active'}
              </span>
              {!session.current && !session.revokedAt && (
                <Button variant="outline" onClick={onRevoke} disabled={busy || !state?.csrfToken}>
                  {busy ? 'Ending session...' : 'End this session'}
                </Button>
              )}
            </div>
          }
        >
          <dl className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <dt className="text-xs text-body">Device</dt>
              <dd className="mt-1 flex items-center gap-2 text-sm font-medium text-heading">
                <Smartphone size={16} aria-hidden="true" />
                <span>{session.deviceName || 'Unknown device'}</span>
              </dd>
            </div>
            <div>
              <dt className="text-xs text-body">Created</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-body">Last active</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.lastSeenAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-body">Expires</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.expiresAt)}</dd>
            </div>
            <div>
              <dt className="text-xs text-body">IP address</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{session.ipAddress || '—'}</dd>
            </div>
            <div>
              <dt className="text-xs text-body">Location</dt>
              <dd className="mt-1 text-sm font-medium text-heading">{session.location || '—'}</dd>
            </div>
          </dl>
        </AccessSectionCard>
      )}
    </div>
  )
}
