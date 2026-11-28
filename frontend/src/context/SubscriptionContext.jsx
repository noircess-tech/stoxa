import { createContext, useCallback, useContext, useState } from 'react'
import { useRegistration } from '../modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useSubscriptionPlans } from '../modules/subscriptions/hooks/useSubscriptionPlans.js'
import { saveSubscriptionSelection } from '../modules/subscriptions/services/subscriptionApi.js'
import { billingCycles } from '../modules/subscriptions/utils/pricingFormatter.js'
import { useAuth } from './AuthContext.jsx'

export const SubscriptionContext = createContext(null)

export function useSubscription() {
  const subscription = useContext(SubscriptionContext)
  if (!subscription) throw new Error('useSubscription requires SubscriptionProvider')
  return subscription
}

export function SubscriptionProvider({ children }) {
  const { state: { organisation } } = useRegistration()
  const { state: { account, csrfToken } } = useAuth()
  const [draft, setDraft] = useState(null)
  const organisationId = organisation?.organisationId
  const catalogue = useSubscriptionPlans(organisationId)
  const activeDraft = draft?.account === account && draft.organisationId === organisationId ? draft : null
  const selectedPlan = activeDraft?.plan ?? catalogue.plans.find(plan => plan.code === activeDraft?.code) ?? null
  const billingCycle = activeDraft?.billingCycle ?? null
  const restoreSelection = useCallback(selection => {
    setDraft(selection ? { account, organisationId, code: selection.plan.code, ...selection } : null)
  }, [account, organisationId])

  function choosePlan(code) {
    if (!organisationId || !catalogue.plans.some(plan => plan.code === code)) return false

    setDraft(current => {
      if (current?.account === account && current.organisationId === organisationId && current.code === code) return current
      return { account, organisationId, code, billingCycle: null }
    })
    return true
  }

  async function chooseBillingCycle(cycle) {
    if (!organisationId || !selectedPlan || !Object.values(billingCycles).includes(cycle)) {
      throw new Error('Choose a plan and billing cycle to continue.')
    }
    if (!csrfToken) throw new Error('Sign in again to save your subscription.')

    const selection = await saveSubscriptionSelection(organisationId, selectedPlan.code, cycle, csrfToken)
    setDraft(current => current === activeDraft ? { ...current, ...selection } : current)
  }

  return (
    <SubscriptionContext.Provider value={{ ...catalogue, selectedPlan, billingCycle, choosePlan, chooseBillingCycle, restoreSelection }}>
      {children}
    </SubscriptionContext.Provider>
  )
}
