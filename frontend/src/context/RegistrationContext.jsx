import { createContext, useRef, useState } from 'react'
import { registerOrganisation } from '../modules/organisation-onboarding/services/organisationApi.js'
import { parseOrganisationDraft } from '../modules/organisation-onboarding/validation/organisationSchema.js'
import { useAuth } from './AuthContext.jsx'

export const RegistrationContext = createContext(null)

export function RegistrationProvider({ children }) {
  const { state: { csrfToken, ...auth } } = useAuth()
  const [registration, setRegistration] = useState(null)
  const pendingAccount = useRef(null)
  const activeRegistration = registration?.accountKey === auth.accountKey ? registration : null
  const resumedOrganisation = auth.signInSession?.organisationId ? {
    organisationId: auth.signInSession.organisationId, name: auth.signInSession.organisationName,
    publicId: auth.signInSession.organisationPublicId, tenantId: auth.signInSession.tenantId,
    membershipPublicId: auth.signInSession.membershipPublicId,
  } : null
  const state = {
    ...auth,
    organisationDraft: activeRegistration?.draft ?? null,
    organisation: activeRegistration?.organisation ?? resumedOrganisation,
    submittingOrganisation: activeRegistration?.submitting ?? false,
    organisationError: activeRegistration?.error ?? '',
  }

  function saveOrganisationDraft(values) {
    if (state.organisation || (auth.accountKey && pendingAccount.current === auth.accountKey)) {
      return { form: 'This organisation registration is already being processed.' }
    }
    if (!state.emailVerified) return { form: 'Verify your email to continue.' }
    const { errors, details } = parseOrganisationDraft(values)
    if (!Object.keys(errors).length) setRegistration({ accountKey: auth.accountKey, draft: details })
    return errors
  }

  async function submitOrganisation() {
    const { accountKey, emailVerified, organisationDraft, organisation } = state
    if (!accountKey || !emailVerified || !csrfToken || !organisationDraft || organisation || pendingAccount.current === accountKey) return

    function update(patch) {
      setRegistration(current => current?.accountKey === accountKey ? { ...current, ...patch } : current)
    }

    pendingAccount.current = accountKey
    update({ submitting: true, error: '' })
    try {
      const identifiers = await registerOrganisation(organisationDraft, csrfToken)
      update({ organisation: { ...organisationDraft, ...identifiers }, submitting: false })
    } catch (error) {
      update({ error: error.message, submitting: false })
    } finally {
      if (pendingAccount.current === accountKey) pendingAccount.current = null
    }
  }

  return (
    <RegistrationContext.Provider value={{ state, saveOrganisationDraft, submitOrganisation }}>
      {children}
    </RegistrationContext.Provider>
  )
}
