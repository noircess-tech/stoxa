import { useEffect, useState } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { getOwnerSession } from '../../authentication/services/authApi.js'

export function useSession(enabled) {
  const { state: { account }, restoreSignIn } = useAuth()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const checking = enabled && !account && result?.attempt !== attempt

  useEffect(() => {
    if (!checking) return
    const controller = new AbortController()
    getOwnerSession(controller.signal).then(
      ({ session, signedOut }) => {
        if (controller.signal.aborted) return
        if (session) restoreSignIn(session)
        setResult({ attempt, signedOut })
      },
      () => {
        if (!controller.signal.aborted) setResult({ attempt, error: 'We couldn’t restore your session. Try again.' })
      },
    )
    return () => controller.abort()
  }, [attempt, checking, restoreSignIn])

  const current = enabled && !account && result?.attempt === attempt ? result : null
  return {
    checking,
    error: current?.error,
    signedOut: current?.signedOut,
    retry: () => setAttempt(previous => previous + 1),
    markSignedOut: () => setResult({ attempt, signedOut: true }),
  }
}
