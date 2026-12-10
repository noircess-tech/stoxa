import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { refreshOwnerSession } from '../services/sessionApi.js'
import { sessionEpoch } from '../services/sessionEvents.js'

const warningMs = 60_000

export function useSessionRefresh(enabled, onExpire) {
  const { state: { csrfToken, sessionExpiresAt }, updateSession } = useAuth()
  const [clock, setClock] = useState(null)
  const [result, setResult] = useState(null)
  const request = useRef(null)
  const active = enabled && Boolean(csrfToken && sessionExpiresAt)
  const current = result?.csrfToken === csrfToken && result?.expiresAt === sessionExpiresAt ? result : null
  const pending = Boolean(current?.pending)

  useEffect(() => () => request.current?.abort(), [])

  useEffect(() => {
    if (!active) return
    let ticker
    const warning = window.setTimeout(() => {
      function tick() {
        setClock({ expiresAt: sessionExpiresAt, seconds: Math.max(0, Math.ceil((sessionExpiresAt - Date.now()) / 1000)) })
      }
      tick()
      ticker = window.setInterval(tick, 1000)
    }, Math.max(0, sessionExpiresAt - warningMs - Date.now()))
    return () => {
      window.clearTimeout(warning)
      window.clearInterval(ticker)
    }
  }, [active, sessionExpiresAt])

  useEffect(() => {
    if (!active || pending) return
    const epoch = sessionEpoch()
    const check = () => { if (epoch === sessionEpoch() && Date.now() >= sessionExpiresAt) onExpire(epoch) }
    const expiry = window.setTimeout(check, Math.max(0, sessionExpiresAt - Date.now()))
    window.addEventListener('stoxa:foreground', check)
    window.addEventListener('visibilitychange', check)
    return () => { window.clearTimeout(expiry); window.removeEventListener('stoxa:foreground', check); window.removeEventListener('visibilitychange', check) }
  }, [active, onExpire, pending, sessionExpiresAt])

  async function renew() {
    if (request.current || !active || current?.unsupported) return
    const controller = new AbortController()
    const epoch = sessionEpoch()
    const key = { csrfToken, expiresAt: sessionExpiresAt }
    request.current = controller
    setResult({ ...key, pending: true })
    try {
      const renewal = await refreshOwnerSession(csrfToken, controller.signal)
      if (!controller.signal.aborted && updateSession(renewal, epoch)) setResult(null)
    } catch (error) {
      if (!controller.signal.aborted && epoch === sessionEpoch()) {
        setResult({ ...key, error: error.message, unsupported: error.unsupported })
      }
    } finally {
      request.current = null
    }
  }

  return {
    secondsLeft: active && clock?.expiresAt === sessionExpiresAt ? clock.seconds : null,
    expiry: sessionExpiresAt,
    pending,
    error: current?.error,
    unsupported: current?.unsupported,
    renew,
  }
}
