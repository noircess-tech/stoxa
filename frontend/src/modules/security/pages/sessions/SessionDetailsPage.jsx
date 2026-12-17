import { useMemo, useState } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Spinner from '../../../../components/ui/Spinner.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import SecurityHeader from '../../components/layout/SecurityHeader.jsx'
import { useSessions } from '../../hooks/useSessions.js'
import { formatDateTime, sessionLabel } from '../../utils/sessionFormatters.js'

export default function SessionDetailsPage({ backTo = '..' }) {
  const { sessionId } = useParams()
  const location = useLocation()
  const navigate = useNavigate()
  const { state } = useAuth()
  const { sessions, loading, error, revoke, busyId } = useSessions()
  const [localError, setLocalError] = useState('')
  const fromState = location.state?.session
  const session = useMemo(() => fromState?.id === sessionId ? fromState : sessions.find(s => s.id === sessionId), [fromState, sessions, sessionId])

  async function onRevoke() {
    if (!session || session.current) return
    if (!state?.csrfToken) { setLocalError('Your session could not be verified. Refresh and try again.'); return }
    setLocalError('')
    const result = await revoke(session.id, state.csrfToken)
    if (result.ok) navigate(backTo, { replace: true })
    else setLocalError(result.error?.message || 'We could not end that session.')
  }

  return <div className="space-y-6">
    <SecurityHeader title="Session details" description="Review this signed-in session and end it if you do not recognize it." action={<Link to={backTo} className="text-sm font-medium text-heading">Back to sessions</Link>} />
    {loading && !session && <Spinner label="Loading session" />}
    <ErrorMessage>{localError || (!session && !loading ? '' : '') || error}</ErrorMessage>
    {!loading && !session && !error && <div className="workspace-frame rounded-panel p-5 text-sm text-body">This session was not found. It may have already been signed out.</div>}
    {session && <div className="workspace-frame rounded-panel p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-heading">{sessionLabel(session)}</h2>
          {session.current && <p className="mt-1 text-sm text-body">This is your current session.</p>}
        </div>
        {!session.current && <Button variant="outline" onClick={onRevoke} disabled={busyId===session.id}>{busyId===session.id ? 'Ending...' : 'End session'}</Button>}
      </div>
      <dl className="grid gap-4 sm:grid-cols-2">
        <div><dt className="text-xs text-body">Device</dt><dd className="mt-1 text-sm font-medium text-heading break-words">{session.deviceName || 'Signed-in device'}</dd></div>
        <div><dt className="text-xs text-body">Session ID</dt><dd className="mt-1 text-sm font-medium text-heading break-all">{session.id}</dd></div>
        <div><dt className="text-xs text-body">Last active</dt><dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.lastSeenAt || session.createdAt)}</dd></div>
        <div><dt className="text-xs text-body">Signed in</dt><dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.createdAt)}</dd></div>
        <div><dt className="text-xs text-body">Expires</dt><dd className="mt-1 text-sm font-medium text-heading">{formatDateTime(session.expiresAt)}</dd></div>
        <div><dt className="text-xs text-body">Current device</dt><dd className="mt-1 text-sm font-medium text-heading">{session.current ? 'Yes' : 'No'}</dd></div>
      </dl>
    </div>}
  </div>
}
