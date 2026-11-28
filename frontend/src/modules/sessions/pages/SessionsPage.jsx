import { useEffect, useRef, useState } from 'react'
import { Navigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import SuccessMessage from '../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { accountPaths, publicPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import SessionList from '../components/SessionList.jsx'
import TerminateSessionDialog from '../components/TerminateSessionDialog.jsx'
import { listOwnerSessions, revokeOwnerSession } from '../services/sessionApi.js'

export default function SessionsPage() {
  const { state: { csrfToken } } = useAuth()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const [selected, setSelected] = useState(null)
  const [ending, setEnding] = useState(false)
  const [actionError, setActionError] = useState('')
  const [notice, setNotice] = useState('')
  const request = useRef(null)

  useEffect(() => {
    if (!csrfToken) return
    const controller = new AbortController()
    listOwnerSessions(controller.signal).then(
      sessions => {
        if (!controller.signal.aborted) setResult({ attempt, csrfToken, sessions })
      },
      error => {
        if (!controller.signal.aborted) setResult({ attempt, csrfToken, error: error.message })
      },
    )
    return () => controller.abort()
  }, [attempt, csrfToken])

  useEffect(() => () => request.current?.abort(), [])

  const current = result?.attempt === attempt && result?.csrfToken === csrfToken ? result : null

  function chooseSession(session) {
    setActionError('')
    setSelected(session)
  }

  async function endSession() {
    if (request.current || !csrfToken || !selected || selected.current) return
    const controller = new AbortController()
    const id = selected.id
    request.current = controller
    setEnding(true)
    setActionError('')
    try {
      await revokeOwnerSession(id, csrfToken, controller.signal)
      if (controller.signal.aborted) return
      setResult(previous => previous?.sessions ? { ...previous, sessions: previous.sessions.filter(session => session.id !== id) } : previous)
      setNotice('Session ended.')
      setSelected(null)
    } catch (error) {
      if (!controller.signal.aborted) setActionError(error.message)
    } finally {
      request.current = null
      if (!controller.signal.aborted) setEnding(false)
    }
  }

  if (!csrfToken) return <Navigate to={publicPaths.signIn} replace state={{ returnTo: { pathname: accountPaths.sessions } }} />

  return (
    <section aria-labelledby="sessions-heading">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 id="sessions-heading" className="text-3xl font-bold tracking-tight text-heading">Active sessions</h1>
          <p className="mt-2 text-sm text-body">Review the devices signed in to your STOXA account.</p>
        </div>
        <Button variant="secondary" disabled={!current || ending}
          onClick={() => { setNotice(''); setAttempt(count => count + 1) }}>
          {current?.error ? 'Try again' : 'Refresh sessions'}
        </Button>
      </header>
      <div className="mt-6 space-y-4">
        {!current && <Spinner label="Loading sessions" />}
        <ErrorMessage>{current?.error}</ErrorMessage>
        <SuccessMessage>{notice}</SuccessMessage>
        {current?.sessions && <SessionList sessions={current.sessions} onEnd={chooseSession} />}
        {current?.sessions?.length === 1 && <p className="text-sm text-body">Only your current session is active.</p>}
      </div>
      <TerminateSessionDialog session={selected} pending={ending} error={actionError}
        onClose={() => { if (!ending) setSelected(null) }} onConfirm={endSession} />
    </section>
  )
}
