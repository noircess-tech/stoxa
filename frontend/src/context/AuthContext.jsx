import { createContext, useCallback, useContext, useState } from 'react'
import { createOwnerAccount, resendOwnerCode, signInOwner, verifyOwnerEmail } from '../modules/authentication/services/authApi.js'
import { advanceSessionEpoch, sessionEpoch } from '../modules/sessions/services/sessionEvents.js'

export const AuthContext = createContext(null)

const initialAuth = {
  account: null, challenge: null, emailVerified: false, csrfToken: null,
  signInSession: null, sessionExpiresAt: null, resumePending: false, signedOut: false, signedOutReason: null,
}

function authenticatedState({ account, csrfToken, sessionExpiresAt, ...signInSession }) {
  return { ...initialAuth, account, csrfToken, sessionExpiresAt, emailVerified: true, signInSession, resumePending: true }
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth requires AuthProvider')
  return auth
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(initialAuth)
  const restoreSignIn = useCallback(session => {
    advanceSessionEpoch()
    setState(current => current.account ? current : authenticatedState(session))
  }, [])
  const finishResume = useCallback(session => {
    setState(current => current.signInSession === session ? { ...current, resumePending: false } : current)
  }, [])
  const clearSignIn = useCallback((expectedEpoch, signedOutReason = null) => {
    if (expectedEpoch != null && expectedEpoch !== sessionEpoch()) return false
    advanceSessionEpoch()
    setState({ ...initialAuth, signedOut: true, signedOutReason })
    return true
  }, [])
  const updateSession = useCallback((session, expectedEpoch) => {
    if (expectedEpoch !== sessionEpoch()) return false
    advanceSessionEpoch()
    setState(current => ({ ...current, ...session }))
    return true
  }, [])

  async function createAccount(values) {
    const account = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phoneNumber: values.phoneNumber.trim(),
    }

    try {
      const challenge = await createOwnerAccount({ ...account, password: values.password, termsAccepted: values.termsAccepted })
      advanceSessionEpoch()
      setState({ ...initialAuth, account, challenge })
      return {}
    } catch (error) {
      if (error.status === 409 || error.code === 'EMAIL_ALREADY_REGISTERED') {
        return { email: 'This email is already registered. Sign in to continue.' }
      }
      return { form: error.message }
    }
  }

  async function signIn(values) {
    try {
      const session = await signInOwner(values)
      advanceSessionEpoch()
      setState(authenticatedState(session))
      return {}
    } catch (error) {
      return { form: error.message }
    }
  }

  async function verifyEmail(code) {
    const challengeId = state.challenge?.id
    if (!challengeId) return { code: 'Start with account creation.' }

    try {
      const session = await verifyOwnerEmail(challengeId, code)
      advanceSessionEpoch()
      setState(current => current.challenge?.id === challengeId ? { ...current, emailVerified: true, ...session } : current)
      return {}
    } catch (error) {
      return { code: error.message, retryAt: error.retryAt }
    }
  }

  async function resend() {
    const challengeId = state.challenge?.id
    if (!challengeId) return { code: 'Start with account creation.' }

    try {
      const challenge = await resendOwnerCode(challengeId)
      setState(current => current.challenge?.id === challengeId && !current.emailVerified ? { ...current, challenge } : current)
      return {}
    } catch (error) {
      return { code: error.message, retryAt: error.retryAt }
    }
  }

  return (
    <AuthContext.Provider value={{ state, createAccount, signIn, verifyEmail, resend, restoreSignIn, finishResume, clearSignIn, updateSession }}>
      {children}
    </AuthContext.Provider>
  )
}
