import { useState } from 'react'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../components/ui/Button.jsx'
import Spinner from '../../../../components/ui/Spinner.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import SecurityHeader from '../../components/layout/SecurityHeader.jsx'
import SessionTable from '../../components/sessions/SessionTable.jsx'
import { useSessions } from '../../hooks/useSessions.js'

export default function SessionsPage() {
  const { state } = useAuth()
  const { sessions, loading, error, busyId, refresh, revoke } = useSessions()
  const [localError, setLocalError] = useState('')
  const [endingAll, setEndingAll] = useState(false)

  async function onRevoke(session) {
    setLocalError('')
    if (!state?.csrfToken) { setLocalError('Your session could not be verified. Refresh and try again.'); return }
    const result = await revoke(session.id, state.csrfToken)
    if (!result.ok) setLocalError(result.error?.message || 'We could not end that session.')
  }

  async function endOthers() {
    if (!state?.csrfToken) { setLocalError('Your session could not be verified. Refresh and try again.'); return }
    const others = sessions.filter(s => !s.current)
    if (!others.length) return
    setEndingAll(true); setLocalError('')
    for (const session of others) {
      // sequential to avoid CSRF/session race issues
      const result = await revoke(session.id, state.csrfToken)
      if (!result.ok) { setLocalError(result.error?.message || 'Some sessions could not be ended.'); break }
    }
    setEndingAll(false)
    refresh()
  }

  return (
    <div className="space-y-6">
      <SecurityHeader title="Active sessions" description="Review devices signed in to your account and end sessions you no longer trust."
        action={<div className="flex flex-wrap gap-3"><Button variant="outline" onClick={refresh} disabled={loading || endingAll}>Refresh</Button><Button variant="outline" onClick={endOthers} disabled={loading || endingAll || sessions.filter(s=>!s.current).length===0}>{endingAll ? 'Ending...' : 'End other sessions'}</Button></div>} />
      {loading && <Spinner label="Loading sessions" />}
      <ErrorMessage>{localError || error}</ErrorMessage>
      {!loading && !error && sessions.length === 0 && <p className="text-sm text-body">No active sessions found.</p>}
      {!loading && sessions.length > 0 && <SessionTable sessions={sessions} onRevoke={onRevoke} busyId={busyId} />}
    </div>
  )
}
