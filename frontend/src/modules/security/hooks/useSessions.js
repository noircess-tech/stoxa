import { useCallback, useEffect, useState } from 'react'
import { listSessions, revokeSession } from '../services/sessionService.js'

export function useSessions() {
  const [sessions, setSessions] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busyId, setBusyId] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    listSessions({ signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setSessions(Array.isArray(data) ? data : data?.sessions ?? []) })
      .catch(err => { if (!controller.signal.aborted) setError(err.message || 'We could not load sessions.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  }, [attempt])

  const refresh = useCallback(() => setAttempt(n => n + 1), [])

  const revoke = useCallback(async (id, csrfToken) => {
    setBusyId(id)
    setError('')
    try {
      await revokeSession(id, { csrfToken })
      setSessions(current => (current || []).filter(session => session.id !== id))
      return { ok: true }
    } catch (err) {
      setError(err.message || 'We could not end that session.')
      return { ok: false, error: err }
    } finally {
      setBusyId('')
    }
  }, [])

  return { sessions: sessions || [], loading, error, busyId, refresh, revoke }
}

export default useSessions
