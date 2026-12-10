import { sessionEpoch } from '../services/sessionEvents.js'
import { useEffect, useState } from 'react'
import { useReconnect } from '../../../components/device/useReconnect.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { getOwnerSession } from '../../authentication/services/authApi.js'

export function useSession(enabled) {
  const { state: { account, signedOut }, restoreSignIn } = useAuth()
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const checking = enabled && !account && !signedOut && result?.attempt !== attempt

  useEffect(() => {
    if (!checking) return
    const controller = new AbortController()
    const epoch = sessionEpoch()
    getOwnerSession(controller.signal).then(
      ({ session, signedOut }) => {
        if (controller.signal.aborted || epoch !== sessionEpoch()) return
        if (session) restoreSignIn(session)
        setResult({ attempt, signedOut })
      },
      () => {
        if (!controller.signal.aborted && epoch === sessionEpoch()) setResult({ attempt, error: 'We couldn’t restore your session. Try again.' })
      },
    )
    return () => controller.abort()
  }, [attempt, checking, restoreSignIn])

  useEffect(() => {
    if (!enabled || account || signedOut || !result?.error) return
    const retry = () => setAttempt(previous => previous + 1)
    window.addEventListener('stoxa:foreground', retry)
    return () => window.removeEventListener('stoxa:foreground', retry)
  }, [enabled, account, signedOut, result?.error])

  const current = enabled && !account && result?.attempt === attempt ? result : null
  useReconnect(Boolean(enabled && !account && !signedOut && current?.error), () => setAttempt(previous => previous + 1))
  return {
    checking,
    error: current?.error,
    signedOut: signedOut || current?.signedOut,
    retry: () => setAttempt(previous => previous + 1),
  }
}
