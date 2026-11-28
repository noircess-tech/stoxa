import { createContext, useRef, useState } from 'react'
import { registerOrganisation } from '../modules/organisation-onboarding/services/organisationApi.js'
import { parseOrganisationDraft } from '../modules/organisation-onboarding/validation/organisationSchema.js'
import { useAuth } from './AuthContext.jsx'

export const RegistrationContext = createContext(null)

export function RegistrationProvider({ children }) {
  const { state: { csrfToken, ...auth } } = useAuth()
  const [registration, setRegistration] = useState(null)
  const pendingAccount = useRef(null)
  const activeRegistration = registration?.account === auth.account ? registration : null
  const resumedOrganisation = auth.signInSession?.organisationId ? {
    organisationId: auth.signInSession.organisationId, name: auth.signInSession.organisationName,
  } : null
  const state = {
    ...auth,
    organisationDraft: activeRegistration?.draft ?? null,
    organisation: activeRegistration?.organisation ?? resumedOrganisation,
    submittingOrganisation: activeRegistration?.submitting ?? false,
    organisationError: activeRegistration?.error ?? '',
  }

  function saveOrganisationDraft(values) {
    if (state.organisation || (auth.account && pendingAccount.current === auth.account)) {
      return { form: 'This organisation registration is already being processed.' }
    }
    if (!state.emailVerified) return { form: 'Verify your email to continue.' }
    const { errors, details } = parseOrganisationDraft(values)
    if (!Object.keys(errors).length) setRegistration({ account: auth.account, draft: details })
    return errors
  }

  async function submitOrganisation() {
    const { account, emailVerified, organisationDraft, organisation } = state
    if (!account || !emailVerified || !csrfToken || !organisationDraft || organisation || pendingAccount.current === account) return

    function update(patch) {
      setRegistration(current => current?.account === account ? { ...current, ...patch } : current)
    }

    pendingAccount.current = account
    update({ submitting: true, error: '' })
    try {
      const organisationId = await registerOrganisation(organisationDraft, csrfToken)
      update({ organisation: { ...organisationDraft, organisationId }, submitting: false })
    } catch (error) {
      update({ error: error.message, submitting: false })
    } finally {
      if (pendingAccount.current === account) pendingAccount.current = null
    }
  }

  return (
    <RegistrationContext.Provider value={{ state, saveOrganisationDraft, submitOrganisation }}>
      {children}
    </RegistrationContext.Provider>
  )
}
