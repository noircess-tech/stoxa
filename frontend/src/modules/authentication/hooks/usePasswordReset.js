import { sessionEpoch } from '../../sessions/services/sessionEvents.js'
import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { completePasswordReset, requestPasswordReset, resendPasswordReset, verifyPasswordReset } from '../services/authApi.js'

const initial = { email: '', challenge: null, proof: null, complete: false }

export function usePasswordReset() {
  const [state, setState] = useState(initial)
  const [pending, setPending] = useState(null)
  const request = useRef(null)
  const { clearSignIn } = useAuth()

  useEffect(() => () => request.current?.abort(), [])

  async function run(action, send, onSuccess) {
    if (request.current) return null
    const controller = new AbortController()
    const epoch = sessionEpoch()
    request.current = controller
    setPending(action)
    try {
      const response = await send(controller.signal)
      if (controller.signal.aborted || epoch !== sessionEpoch()) return null
      onSuccess(response)
      return { ok: true }
    } catch (error) {
      if (controller.signal.aborted) return null
      return { error: error.message, expired: error.expired, retryAt: error.retryAt ?? 0 }
    } finally {
      request.current = null
      if (!controller.signal.aborted) setPending(null)
    }
  }

  function begin(email) {
    const address = email.trim()
    return run('request', signal => requestPasswordReset(address, signal), challenge => {
      setState({ ...initial, email: address, challenge })
    })
  }

  function resend() {
    if (!state.challenge?.id) return { error: 'Request a new code.', expired: true }
    return run('resend', signal => resendPasswordReset(state.challenge.id, signal), challenge => {
      setState(current => ({ ...current, challenge, proof: null }))
    })
  }

  function verify(code) {
    if (!state.challenge?.id || Date.now() >= state.challenge.expiresAt) return { error: 'Request a new code.', expired: true }
    if (typeof code !== 'string' || !/^\d{6}$/.test(code)) return { error: 'Enter all six digits.' }
    return run('verify', signal => verifyPasswordReset(state.challenge.id, code, signal), proof => {
      setState(current => ({ ...current, challenge: null, proof }))
    })
  }

  function reset(password) {
    if (!state.proof?.token || Date.now() >= state.proof.expiresAt) {
      return { error: 'Your password reset has expired. Request a new code.', expired: true }
    }
    return run('reset', signal => completePasswordReset(state.proof.token, password, signal), () => {
      setState({ ...initial, complete: true })
      clearSignIn()
    })
  }

  return { ...state, pending, begin, resend, verify, reset }
}
