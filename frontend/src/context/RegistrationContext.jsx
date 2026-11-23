import { createContext, useState } from 'react'
import {
  createPreviewAccount,
  initialRegistration,
  registerPreviewOrganisation,
  resendPreviewCode,
  verifyPreviewEmail,
} from '../../../shared/onboarding/registration.mjs'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'

export const RegistrationContext = createContext(null)

export function RegistrationProvider({ children }) {
  const [state, setState] = useState(initialRegistration)

  function apply(result) {
    if (result.state) setState(result.state)
    return result.errors ?? {}
  }

  function choosePlan(code) {
    if (state.organisation && state.emailVerified && previewPlans.some(plan => plan.code === code)) {
      setState({ ...state, selectedPlan: code })
    }
  }

  return (
    <RegistrationContext.Provider value={{
      state,
      createAccount: values => apply(createPreviewAccount(state, values)),
      verifyEmail: code => apply(verifyPreviewEmail(state, code)),
      resend: () => apply(resendPreviewCode(state)),
      register: values => apply(registerPreviewOrganisation(state, values)),
      choosePlan,
    }}>
      {children}
    </RegistrationContext.Provider>
  )
}
