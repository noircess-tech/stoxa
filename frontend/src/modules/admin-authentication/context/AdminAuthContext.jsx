import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
import {
  completeAdminSetup, finishAdminRecovery, getAdminSession, refreshAdminSession,
  resendAdminInvitation, resendAdminRecovery, signInAdmin, signOutAdmin,
  startAdminRecovery, validateAdminInvitation, verifyAdminInvitation, verifyAdminRecovery,
} from '../services/adminAuthApi.js'

const AdminAuthContext = createContext(null)

const emptySession = {
  account: null, adminId: null, role: null, permissions: [],
  csrfToken: null, sessionExpiresAt: null,
}

const initialState = {
  status: 'loading', ...emptySession, activation: null, recovery: null, error: null,
}

export function useAdminAuth() {
  const context = useContext(AdminAuthContext)
  if (!context) throw new Error('useAdminAuth requires AdminAuthProvider')
  return context
}

export function AdminAuthProvider({ children }) {
  const [state, setState] = useState(initialState)
  const generation = useRef(0)

  const refresh = useCallback(async ({ signal } = {}) => {
    const requestId = ++generation.current
    try {
      const session = await getAdminSession(signal)
      if (requestId !== generation.current || signal?.aborted) return { ignored: true }
      setState(current => ({ ...current, ...emptySession, ...session,
        status: session ? 'authenticated' : 'anonymous', error: null }))
      return { ok: Boolean(session) }
    } catch (error) {
      if (requestId !== generation.current || signal?.aborted) return { ignored: true }
      setState(current => ({ ...current, status: 'error', error: error.message }))
      return { form: error.message }
    }
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    void refresh({ signal: controller.signal })
    return () => controller.abort()
  }, [refresh])

  const login = useCallback(async values => {
    const requestId = ++generation.current
    try {
      const session = await signInAdmin(values)
      if (requestId !== generation.current) return { ignored: true }
      setState(current => ({ ...current, ...session, status: 'authenticated', error: null,
        activation: null, recovery: null }))
      return { ok: true, adminId: session.adminId }
    } catch (error) {
      if (requestId !== generation.current) return { ignored: true }
      setState(current => ({ ...current, status: 'anonymous', error: error.message }))
      return { form: error.message }
    }
  }, [])

  const logout = useCallback(async () => {
    const requestId = ++generation.current
    if (!state.csrfToken) {
      setState(current => ({ ...current, ...emptySession, status: 'anonymous', error: null }))
      return { ok: true }
    }
    try {
      await signOutAdmin(state.csrfToken)
      if (requestId === generation.current) {
        setState(current => ({ ...current, ...emptySession, status: 'anonymous', error: null }))
      }
      return { ok: true }
    } catch (error) {
      if (error.status === 401) {
        setState(current => ({ ...current, ...emptySession, status: 'anonymous', error: null }))
        return { ok: true }
      }
      return { form: error.message }
    }
  }, [state.csrfToken])

  const renew = useCallback(async () => {
    if (!state.csrfToken) return { form: 'Sign in to continue.' }
    const requestId = ++generation.current
    try {
      const session = await refreshAdminSession(state.csrfToken)
      if (requestId !== generation.current) return { ignored: true }
      setState(current => ({ ...current, ...session, status: 'authenticated', error: null }))
      return { ok: true }
    } catch (error) {
      if (requestId === generation.current && error.status === 401) {
        setState(current => ({ ...current, ...emptySession, status: 'anonymous', error: null }))
      }
      return { form: error.message }
    }
  }, [state.csrfToken])

  const validateInvitation = useCallback(async token => {
    if (!token) return { form: 'Open the invitation link sent to your email.' }
    try {
      const invitation = await validateAdminInvitation(token)
      setState(current => ({ ...current, activation: { token, invitation, setupToken: null, verified: false }, error: null }))
      return { ok: true, invitation }
    } catch (error) {
      setState(current => ({ ...current, activation: null }))
      return { form: error.message }
    }
  }, [])

  const verifyInvitation = useCallback(async code => {
    const token = state.activation?.token
    if (!token) return { form: 'Open your administrator invitation link first.' }
    try {
      const proof = await verifyAdminInvitation(token, code)
      setState(current => current.activation?.token === token
        ? { ...current, activation: { ...current.activation, ...proof, verified: true } }
        : current)
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [state.activation?.token])

  const resendInvitation = useCallback(async () => {
    const token = state.activation?.token
    if (!token) return { form: 'Open your administrator invitation link first.' }
    try {
      await resendAdminInvitation(token)
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [state.activation?.token])

  const completeSetup = useCallback(async values => {
    const activation = state.activation
    if (!activation?.verified || !activation.setupToken || Date.parse(activation.expiresAt) <= Date.now()) {
      return { form: 'Verify your invitation again before creating your administrator account.' }
    }
    try {
      await completeAdminSetup({ ...values, setupToken: activation.setupToken })
      setState(current => ({ ...current, activation: null }))
      return { ok: true }
    } catch (error) {
      if (error.status === 409 || error.code === 'USERNAME_ALREADY_REGISTERED') {
        return { username: 'This username is already taken. Choose another.' }
      }
      return { form: error.message }
    }
  }, [state.activation])

  const requestRecovery = useCallback(async identifier => {
    try {
      const challenge = await startAdminRecovery(identifier)
      setState(current => ({ ...current, recovery: { identifier, ...challenge, resetToken: null } }))
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [])

  const resendRecovery = useCallback(async () => {
    if (!state.recovery?.challengeId) return { form: 'Request a reset code first.' }
    try {
      const challenge = await resendAdminRecovery(state.recovery.challengeId)
      setState(current => ({ ...current, recovery: { ...current.recovery, ...challenge, resetToken: null } }))
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [state.recovery?.challengeId])

  const verifyRecovery = useCallback(async code => {
    if (!state.recovery?.challengeId) return { form: 'Request a reset code first.' }
    try {
      const proof = await verifyAdminRecovery(state.recovery.challengeId, code)
      setState(current => ({ ...current, recovery: { ...current.recovery, ...proof } }))
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [state.recovery?.challengeId])

  const completeRecovery = useCallback(async password => {
    const recovery = state.recovery
    if (!recovery?.resetToken || Date.parse(recovery.expiresAt) <= Date.now()) {
      return { form: 'Your reset has expired. Request a new code.' }
    }
    try {
      await finishAdminRecovery(recovery.resetToken, password)
      setState(current => ({ ...current, recovery: null }))
      return { ok: true }
    } catch (error) {
      return { form: error.message }
    }
  }, [state.recovery])

  return (
    <AdminAuthContext.Provider value={{ state, login, logout, refresh, renew,
      validateInvitation, verifyInvitation, resendInvitation, completeSetup,
      requestRecovery, resendRecovery, verifyRecovery, completeRecovery }}>
      {children}
    </AdminAuthContext.Provider>
  )
}
