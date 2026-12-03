import { createContext, useCallback, useContext, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { needsSubscriptionCatalogue } from '../constants/routePaths.js'
import { useRegistration } from '../modules/organisation-onboarding/hooks/useOrganisationRegistration.js'
import { getOrganisationOnboarding } from '../modules/organisation-onboarding/services/organisationApi.js'
import { canRetryPayment, getPaymentStatus, latestPaymentId } from '../modules/payments/services/paymentApi.js'
import { useSubscriptionPlans } from '../modules/subscriptions/hooks/useSubscriptionPlans.js'
import { saveSubscriptionSelection } from '../modules/subscriptions/services/subscriptionApi.js'
import { billingCycles } from '../modules/subscriptions/utils/pricingFormatter.js'
import { useAuth } from './AuthContext.jsx'
import { arrangements, enterprisePlanCode } from '../modules/subscriptions/services/subscriptionLifecycle.js'

export const SubscriptionContext = createContext(null)

export function useSubscription() {
  const subscription = useContext(SubscriptionContext)
  if (!subscription) throw new Error('useSubscription requires SubscriptionProvider')
  return subscription
}

export function SubscriptionProvider({ children }) {
  const { state: { organisation } } = useRegistration()
  const { state: { accountKey, csrfToken } } = useAuth()
  const [draft, setDraft] = useState(null)
  const organisationId = organisation?.organisationId
  const { pathname } = useLocation()
  const catalogue = useSubscriptionPlans(Boolean(organisationId) || needsSubscriptionCatalogue(pathname))
  const activeDraft = draft?.accountKey === accountKey && draft.organisationId === organisationId ? draft : null
  const selectedPlan = activeDraft?.plan ?? catalogue.plans.find(plan => plan.code === activeDraft?.code) ?? null
  const billingCycle = activeDraft?.billingCycle ?? null
  const arrangement = activeDraft?.arrangement ?? arrangements.paid
  const trialOffer = activeDraft?.trialOffer ?? null
  const configurationStage = activeDraft?.configurationStage ?? null
  const restoreSelection = useCallback(selection => {
    setDraft(selection ? { accountKey, organisationId, code: selection.plan.code, ...selection } : null)
  }, [accountKey, organisationId])

  function choosePlan(code, offer = null, preferredCycle = null) {
    if (!organisationId || !catalogue.plans.some(plan => plan.code === code) ||
        (offer && code !== enterprisePlanCode)) return false
    const nextArrangement = offer ? arrangements.trial : arrangements.paid
    const cycle = Object.values(billingCycles).includes(preferredCycle) ? preferredCycle : null
    setDraft(current => {
      if (current?.accountKey === accountKey && current.organisationId === organisationId && current.code === code &&
          current.arrangement === nextArrangement && current.trialOffer?.offerId === offer?.offerId &&
          (!cycle || current.billingCycle === cycle)) return current
      return {
        accountKey,
        organisationId,
        code,
        billingCycle: cycle ?? (current?.organisationId === organisationId ? current.billingCycle : null),
        arrangement: nextArrangement,
        trialOffer: offer,
      }
    })
    return true
  }

  async function chooseBillingCycle(cycle, configurationVersion) {
    if (!organisationId || !selectedPlan || !Object.values(billingCycles).includes(cycle)) {
      throw new Error('Choose a plan and billing cycle to continue.')
    }
    if (!csrfToken) throw new Error('Sign in again to save your subscription.')

    const progress = await getOrganisationOnboarding(organisationId)
    const existing = latestPaymentId(progress)
    if (existing === undefined || !['CHOOSE_PLAN', 'COMPLETE_PAYMENT'].includes(progress.nextStep)) {
      throw new Error('We couldn’t confirm that you can change this subscription. Check your onboarding status.')
    }
    if (existing && !canRetryPayment(await getPaymentStatus(organisationId, existing))) {
      throw Object.assign(new Error('Check your open payment before changing this subscription.'), { paymentId: existing })
    }
    const selection = await saveSubscriptionSelection(organisationId, selectedPlan.code, cycle, csrfToken, trialOffer, configurationVersion)
    setDraft(current => current === activeDraft ? { ...current, ...selection } : current)
  }

  return (
    <SubscriptionContext.Provider value={{ ...catalogue, selectedPlan, billingCycle, arrangement, trialOffer, configurationStage, choosePlan, chooseBillingCycle, restoreSelection }}>
      {children}
    </SubscriptionContext.Provider>
  )
}
