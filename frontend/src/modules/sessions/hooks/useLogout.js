import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { signOutOwner } from '../services/sessionApi.js'
import { sessionEpoch } from '../services/sessionEvents.js'

export function useLogout() {
  const { state: { csrfToken }, clearSignIn } = useAuth()
  const navigate = useNavigate()
  const pending = useRef(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  async function logout() {
    if (pending.current || !csrfToken) return
    const epoch = sessionEpoch()
    pending.current = true
    setSubmitting(true)
    setError('')
    try {
      await signOutOwner(csrfToken)
      if (clearSignIn(epoch, 'logout')) navigate(publicPaths.signIn, { replace: true, state: { signedOut: true } })
    } catch (failure) {
      if (epoch === sessionEpoch()) setError(failure.message)
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return { logout, submitting, error }
}
