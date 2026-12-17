import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Smartphone, LogOut, RefreshCw } from 'lucide-react'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import { useAuth } from '../../../../../context/AuthContext.jsx'
import { useSessions } from '../../../../../modules/security/hooks/useSessions.js'

export default function SessionsPage({ basePath = '' }) {
  const { state } = useAuth()
  const { sessions, loading, error, busyId, refresh, revoke } = useSessions()
  const [localError, setLocalError] = useState('')
  const [endingAll, setEndingAll] = useState(false)

  const activeSessions = sessions.filter(s => s.current || !s.revokedAt)
  const previousSessions = sessions.filter(s => s.revokedAt && !s.current)

  async function onRevoke(session) {
    setLocalError('')
    if (!state?.csrfToken) {
      setLocalError('Your session could not be verified. Refresh and try again.')
      return
    }
    const result = await revoke(session.id, state.csrfToken)
    if (!result.ok) setLocalError(result.error?.message || 'We could not end that session.')
  }

  async function endOthers() {
    if (!state?.csrfToken) {
      setLocalError('Your session could not be verified. Refresh and try again.')
      return
    }
    const others = sessions.filter(s => !s.current)
    if (!others.length) return
    setEndingAll(true); setLocalError('')
    for (const session of others) {
      const result = await revoke(session.id, state.csrfToken)
      if (!result.ok) { setLocalError(result.error?.message || 'Some sessions could not be ended.'); break }
    }
    setEndingAll(false)
    refresh()
  }

  function formatDevice(session) {
    return session.deviceName || session.userAgent || 'Unknown device'
  }

  function formatLastActive(session) {
    const date = session.lastSeenAt || session.createdAt
    if (!date) return '—'
    return new Date(date).toLocaleString()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Sessions"
        description="Review devices signed in to your account and end sessions you no longer trust."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={refresh} disabled={loading || endingAll}>
              <RefreshCw size={16} aria-hidden="true" />
              <span>Refresh</span>
            </Button>
            <Button variant="outline" onClick={endOthers} disabled={loading || endingAll || sessions.filter(s => !s.current).length === 0}>
              {endingAll ? 'Ending...' : 'End other sessions'}
            </Button>
          </div>
        }
      />

      {loading && (
        <div className="access-empty-state">
          <Smartphone size={40} className="access-empty-icon" aria-hidden="true" />
          <h3 className="access-empty-title">Loading sessions</h3>
          <p className="access-empty-description">Please wait while we retrieve your active sessions.</p>
        </div>
      )}

      {!loading && error && (
        <div className="access-empty-state">
          <ShieldAlert size={40} className="access-empty-icon" aria-hidden="true" />
          <h3 className="access-empty-title">Unable to load sessions</h3>
          <p className="access-empty-description">{error}</p>
          <button onClick={refresh} className="access-action-btn access-action-btn is-primary">
            <RefreshCw size={16} aria-hidden="true" />
            <span>Try again</span>
          </button>
        </div>
      )}

      {!loading && !error && sessions.length === 0 && (
        <div className="access-empty-state">
          <Smartphone size={40} className="access-empty-icon" aria-hidden="true" />
          <h3 className="access-empty-title">No active sessions</h3>
          <p className="access-empty-description">There are no active sessions for your account.</p>
        </div>
      )}

      {!loading && !error && sessions.length > 0 && (
        <>
          <section className="access-section space-y-4">
            <div className="access-section-header">
              <div>
                <h2 className="access-section-title">Active sessions</h2>
                <p className="access-section-description">Devices currently signed in to your account.</p>
              </div>
            </div>
            <div className="access-section-body">
              <div className="access-desktop-only">
                <table className="access-table">
                  <thead>
                    <tr>
                      <th>Device</th>
                      <th className="w-48">Last active</th>
                      <th className="w-48">Status</th>
                      <th className="w-40">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeSessions.map(session => (
                      <tr key={session.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <Smartphone size={18} aria-hidden="true" />
                            <span className="text-sm text-[var(--color-access-heading)]">{formatDevice(session)}</span>
                            {session.current && <span className="ml-2 size-1.5 rounded-full bg-[var(--color-access-blue)]" aria-label="This device" />}
                          </div>
                          <p className="text-xs text-[var(--color-access-body)] mt-1">{session.ipAddress || '—'}</p>
                        </td>
                        <td>
                          <p className="text-sm text-[var(--color-access-heading)]">{formatLastActive(session)}</p>
                        </td>
                        <td>
                          <span className="access-badge access-badge-active">
                            <svg xmlns="http://www.w3.org/2000/svg" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10" /></svg>
                            Active
                          </span>
                        </td>
                        <td>
                          {!session.current && (
                            <Link to={`${basePath}/security/sessions/${encodeURIComponent(session.id)}`} className="access-action-btn">
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /><circle cx="12" cy="8" r="7" /></svg>
                              <span className="ml-1">Details</span>
                            </Link>
                          )}
                          {!session.current && (
                            <button className="access-action-btn is-danger" onClick={() => onRevoke(session)} disabled={busyId === session.id}>
                              {busyId === session.id ? 'Ending...' : 'End session'}
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12" /></svg>
                            </button>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="access-mobile-only space-y-2">
                {activeSessions.map(session => (
                  <div key={session.id} className="access-session-item">
                    <div className="min-w-0 flex-1">
                      <p className="access-session-device">{formatDevice(session)}</p>
                      <p className="access-session-meta">
                        {session.current ? 'This device • ' : ''}{formatLastActive(session)}
                      </p>
                    </div>
                    <div className="access-session-actions">
                      <span className="access-badge access-badge-active">Active</span>
                      {!session.current && (
                        <button className="access-action-btn is-danger" onClick={() => onRevoke(session)} disabled={busyId === session.id}>
                          End
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {previousSessions.length > 0 && (
            <section className="access-section space-y-4">
              <div className="access-section-header">
                <div>
                  <h2 className="access-section-title">Previous sessions</h2>
                  <p className="access-section-description">Recently ended sessions and their last activity.</p>
                </div>
              </div>
              <div className="access-section-body">
                <div className="access-desktop-only">
                  <table className="access-table">
                    <thead>
                      <tr>
                        <th>Device</th>
                        <th className="w-48">Last active</th>
                        <th className="w-32">Status</th>
                        <th className="w-40">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {previousSessions.map(session => (
                        <tr key={session.id}>
                          <td>
                            <div className="flex items-center gap-2">
                              <Smartphone size={18} aria-hidden="true" />
                              <span className="text-sm text-[var(--color-access-heading)]">{formatDevice(session)}</span>
                            </div>
                          </td>
                          <td>
                            <p className="text-sm text-[var(--color-access-heading)]">{formatLastActive(session)}</p>
                          </td>
                          <td>
                            <span className="access-badge access-badge-inactive">Ended</span>
                          </td>
                          <td>
                            <Link to={`${basePath}/security/sessions/${encodeURIComponent(session.id)}`} className="access-action-btn">
                              <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 18 6-6-6-6" /><circle cx="12" cy="8" r="7" /></svg>
                              Details
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="access-mobile-only space-y-2">
                  {previousSessions.map(session => (
                    <div key={session.id} className="access-session-item">
                      <div className="min-w-0 flex-1">
                        <p className="access-session-device">{formatDevice(session)}</p>
                        <p className="access-session-meta">{formatLastActive(session)}</p>
                      </div>
                      <span className="access-badge access-badge-inactive">Ended</span>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  )
}
