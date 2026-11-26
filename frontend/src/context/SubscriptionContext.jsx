import { createContext, useContext, useState } from 'react'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'
import { useRegistration } from '../modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import { billingCycles } from '../modules/subscriptions/utils/pricingFormatter.js'

export const SubscriptionContext = createContext(null)

export function useSubscription() {
  const subscription = useContext(SubscriptionContext)
  if (!subscription) throw new Error('useSubscription requires SubscriptionProvider')
  return subscription
}

export function SubscriptionProvider({ children }) {
  const { state: { organisation } } = useRegistration()
  const [draft, setDraft] = useState(null)
  const organisationId = organisation?.organisationId
  const activeDraft = draft?.organisationId === organisationId ? draft : null
  const selectedPlan = previewPlans.find(plan => plan.code === activeDraft?.code) ?? null
  const billingCycle = activeDraft?.billingCycle ?? null

  function choosePlan(code) {
    if (!organisationId || !previewPlans.some(plan => plan.code === code)) return false

    setDraft(current => {
      if (current?.organisationId === organisationId && current.code === code) return current
      return { organisationId, code, billingCycle: null }
    })
    return true
  }

  function chooseBillingCycle(cycle) {
    if (!selectedPlan || !Object.values(billingCycles).includes(cycle)) return false

    setDraft(current => {
      if (current?.organisationId !== organisationId || current.code !== selectedPlan.code) return current
      return { ...current, billingCycle: cycle }
    })
    return true
  }

  return (
    <SubscriptionContext.Provider value={{ plans: previewPlans, selectedPlan, billingCycle, choosePlan, chooseBillingCycle }}>
      {children}
    </SubscriptionContext.Provider>
  )
}
