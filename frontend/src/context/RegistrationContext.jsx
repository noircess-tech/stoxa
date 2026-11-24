import { createContext, useState } from 'react'
import {
  initialRegistration,
  registerPreviewOrganisation,
} from '../../../shared/onboarding/registration.mjs'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'
import { createOwnerAccount, resendOwnerCode, verifyOwnerEmail } from '../modules/authentication/services/authApi.js'

export const RegistrationContext = createContext(null)

export function RegistrationProvider({ children }) {
  const [state, setState] = useState(initialRegistration)

  function apply(result) {
    if (result.state) setState(result.state)
    return result.errors ?? {}
  }

  async function createAccount(values) {
    const account = {
      firstName: values.firstName.trim(),
      lastName: values.lastName.trim(),
      email: values.email.trim(),
      phoneNumber: values.phoneNumber.trim(),
    }

    try {
      const challenge = await createOwnerAccount({ ...account, password: values.password, termsAccepted: values.termsAccepted })
      setState({ ...initialRegistration, account, challenge })
      return {}
    } catch (error) {
      if (error.status === 409 || error.code === 'EMAIL_ALREADY_REGISTERED') {
        return { email: 'This email is already registered. Sign in to continue.' }
      }
      return { form: error.message }
    }
  }

  async function verifyEmail(code) {
    const challengeId = state.challenge.id
    try {
      await verifyOwnerEmail(challengeId, code)
      setState(current => current.challenge?.id === challengeId ? { ...current, emailVerified: true } : current)
      return {}
    } catch (error) {
      return { code: error.message, retryAt: error.retryAt }
    }
  }

  async function resend() {
    const challengeId = state.challenge.id
    try {
      const challenge = await resendOwnerCode(challengeId)
      setState(current => current.challenge?.id === challengeId ? { ...current, challenge } : current)
      return {}
    } catch (error) {
      return { code: error.message, retryAt: error.retryAt }
    }
  }

  function choosePlan(code) {
    if (state.organisation && state.emailVerified && previewPlans.some(plan => plan.code === code)) {
      setState({ ...state, selectedPlan: code })
    }
  }

  return (
    <RegistrationContext.Provider value={{
      state,
      createAccount,
      verifyEmail,
      resend,
      register: values => apply(registerPreviewOrganisation(state, values)),
      choosePlan,
    }}>
      {children}
    </RegistrationContext.Provider>
  )
}
