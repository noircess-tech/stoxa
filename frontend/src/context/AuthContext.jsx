import { clearNativeToken } from '../mobile/native/sessionStorage.js'
import { createContext, useCallback, useContext, useState, useRef } from 'react'
import { createOwnerAccount, resendOwnerCode, saveOwnerProfile, signInOwner, verifyOwnerEmail, uploadOwnerProfilePhoto, removeOwnerProfilePhoto } from '../modules/authentication/services/authApi.js'
import { advanceSessionEpoch, sessionEpoch } from '../modules/sessions/services/sessionEvents.js'

export const AuthContext = createContext(null)

const initialAuth = {
  account: null, accountKey: null, challenge: null, emailVerified: false, csrfToken: null,
  signInSession: null, sessionExpiresAt: null, resumePending: false, signedOut: false, signedOutReason: null,
}

function authenticatedState({ account, csrfToken, sessionExpiresAt, ...signInSession }) {
  return { ...initialAuth, account, accountKey: account, csrfToken, sessionExpiresAt, emailVerified: true, signInSession, resumePending: true }
}

export function useAuth() {
  const auth = useContext(AuthContext)
  if (!auth) throw new Error('useAuth requires AuthProvider')
  return auth
}

export function AuthProvider({ children }) {
  const [state, setState] = useState(initialAuth)
  const signingIn = useRef(false)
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
    clearNativeToken().catch(() => {})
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
      username: values.username.trim().toLowerCase(),
      phoneNumber: values.phoneNumber.trim(),
    }

    try {
      const challenge = await createOwnerAccount({ ...account, password: values.password, termsAccepted: values.termsAccepted })
      advanceSessionEpoch()
      setState({ ...initialAuth, account, accountKey: account, challenge })
      return {}
    } catch (error) {
      if (['USERNAME_ALREADY_REGISTERED', 'USERNAME_TAKEN'].includes(error.code)) {
        return { username: 'This username is already taken. Choose a different one.' }
      }
      if (error.status === 409 || error.code === 'EMAIL_ALREADY_REGISTERED') {
        return { email: 'This email is already registered. Sign in to continue.' }
      }
      return { form: error.message }
    }
  }

  async function signIn(values) {
    if (signingIn.current) return { form: 'Sign-in is already in progress.' }
    signingIn.current = true
    try {
      const session = await signInOwner(values)
      if (session.nextStep === 'CONFIRM_ADMIN_ACCESS') {
        return { adminConfirmationRequired: true }
      }
      advanceSessionEpoch()
      setState(authenticatedState(session))
      return {}
    } catch (error) {
      return { form: error.message }
    } finally { signingIn.current = false }
  }

  async function verifyEmail(code) {
    const challengeId = state.challenge?.id
    if (!challengeId) return { code: 'Start with account creation.' }

    try {
      const { accountPublicId, ...session } = await verifyOwnerEmail(challengeId, code)
      advanceSessionEpoch()
      setState(current => current.challenge?.id === challengeId ? {
        ...current, emailVerified: true, ...session,
        account: accountPublicId && current.account ? { ...current.account, publicId: accountPublicId } : current.account,
      } : current)
      return {}
    } catch (error) {
      return { code: error.message, retryAt: error.retryAt }
    }
  }

  async function updateAccountDetails(values) {
    const { account, accountKey, emailVerified, csrfToken } = state
    if (!account || !emailVerified || !csrfToken) {
      return { form: 'Verify your email or sign in before editing your details.' }
    }
    try {
      const profile = await saveOwnerProfile(values, account.email, csrfToken)
      setState(current => current.accountKey === accountKey ? { ...current, account: { ...current.account, ...profile } } : current)
      return {}
    } catch (error) {
      return { [error.field === 'username' ? 'username' : 'form']: error.message }
    }
  }

  async function changeProfilePhoto(file) {
    const { account, accountKey, emailVerified, csrfToken } = state
    if (!account || !emailVerified || !csrfToken) throw new Error('Sign in again to update your photo.')
    const result = file ? await uploadOwnerProfilePhoto(file, csrfToken) : await removeOwnerProfilePhoto(csrfToken)
    setState(current => current.accountKey === accountKey
      ? { ...current, account: { ...current.account, ...result } } : current)
    return result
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
    <AuthContext.Provider value={{ state, createAccount, signIn, verifyEmail, resend, restoreSignIn, finishResume, clearSignIn, updateSession, updateAccountDetails, changeProfilePhoto }}>
      {children}
    </AuthContext.Provider>
  )
}
