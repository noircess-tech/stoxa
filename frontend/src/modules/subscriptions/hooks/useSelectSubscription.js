import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useSubscriptionConfiguration } from './useSubscriptionConfiguration.js'
import { getEnterpriseTrialOffer } from '../services/subscriptionApi.js'
import { enterprisePlanCode } from '../services/subscriptionLifecycle.js'
import { canPurchasePlan } from '../services/subscriptionPricingService.js'

export function useSelectSubscription(preferredPlan, { autoStartTrial = false } = {}) {
  const { plans, loadingPlans, plansError, retryPlans, selectedPlan, choosePlan } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const { activeCatalogue, publicCatalogue, publicCatalogueLoading, draft, changePlan } = useSubscriptionConfiguration()
  const [selection, setChoice] = useState(null)
  const [trialCheck, setTrialCheck] = useState({ checking: false, error: '' })
  const request = useRef(null)
  const navigate = useNavigate()
  const choice = selection ?? selectedPlan?.code ?? draft?.planCode ?? preferredPlan?.code ?? ''
  const chosenPlan = plans.find(plan => plan.code === choice)
  const canContinue = Boolean(chosenPlan && canPurchasePlan(activeCatalogue, choice, draft?.billingCycle))
  const trialPublished = publicCatalogue?.trialOffer?.enabled === true
  const next = withPreferredPlan(registrationPaths.billing, choice || preferredPlan?.code)

  useEffect(() => () => request.current?.abort(), [])

  /**
   * Starts the trial from a link, for testing and for direct navigation.
   *
   * Deliberately not a bypass: it calls the same eligibility endpoint and the
   * same choosePlan as the button, so a link cannot open a trial the product
   * would otherwise refuse. What it removes is the need to click through plan
   * and billing, which is what made the trial unreachable while it was being
   * built.
   */
  const autoTrial = useRef(false)
  const startAutoTrial = useEffectEvent(() => { void chooseTrial() })
  useEffect(() => {
    if (!autoStartTrial || autoTrial.current || request.current) return
    if (!organisation?.organisationId || loadingPlans || publicCatalogueLoading || !trialPublished ||
        chosenPlan?.code !== enterprisePlanCode) return
    autoTrial.current = true
    startAutoTrial()
  }, [autoStartTrial, organisation?.organisationId, loadingPlans, publicCatalogueLoading, trialPublished, chosenPlan?.code])

  function submit(event) {
    event.preventDefault()
    if (canContinue && !request.current && choosePlan(choice, null, draft?.billingCycle)) {
      changePlan(choice)
      navigate(next)
    }
  }

  async function chooseTrial() {
    if (!canContinue || !trialPublished || !organisation?.organisationId ||
        chosenPlan?.code !== enterprisePlanCode || request.current) return
    const controller = new AbortController()
    request.current = controller
    setTrialCheck({ checking: true, error: '' })
    try {
      const result = await getEnterpriseTrialOffer(organisation.organisationId, controller.signal)
      if (controller.signal.aborted) return
      if (result.eligible && choosePlan(enterprisePlanCode, result.offer, draft?.billingCycle)) {
        changePlan(enterprisePlanCode)
        navigate(next)
        return
      }
      setTrialCheck({ checking: false, error: result.reason || 'Choose the Enterprise plan and try again.' })
    } catch (error) {
      if (controller.signal.aborted) return
      if (error.status === 401) {
        navigate(publicPaths.signIn, { state: { returnTo: { pathname: registrationPaths.plan } } })
        return
      }
      setTrialCheck({ checking: false, error: 'We couldn’t confirm trial eligibility. You can try again or subscribe now.' })
    } finally {
      if (request.current === controller) request.current = null
    }
  }

  function select(code) {
    setChoice(code)
    setTrialCheck({ checking: false, error: '' })
  }

  return {
    plans, loadingPlans, plansError, retryPlans, choice, chosenPlan, canContinue, setChoice: select, submit, chooseTrial, trialCheck,
  }
}
