import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { getEnterpriseTrialOffer } from '../services/subscriptionApi.js'
import { enterprisePlanCode } from '../services/subscriptionLifecycle.js'

export function useSelectSubscription(preferredPlan) {
  const { plans, loadingPlans, plansError, retryPlans, selectedPlan, choosePlan } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const [selection, setChoice] = useState(null)
  const [trialCheck, setTrialCheck] = useState({ checking: false, error: '' })
  const request = useRef(null)
  const navigate = useNavigate()
  const choice = selection ?? selectedPlan?.code ?? preferredPlan?.code ?? ''
  const chosenPlan = plans.find(plan => plan.code === choice)
  const next = withPreferredPlan(registrationPaths.billing, preferredPlan?.code)

  useEffect(() => () => request.current?.abort(), [])

  function submit(event) {
    event.preventDefault()
    if (!request.current && choosePlan(choice)) navigate(next)
  }

  async function chooseTrial() {
    if (!organisation?.organisationId || chosenPlan?.code !== enterprisePlanCode || request.current) return
    const controller = new AbortController()
    request.current = controller
    setTrialCheck({ checking: true, error: '' })
    try {
      const result = await getEnterpriseTrialOffer(organisation.organisationId, controller.signal)
      if (controller.signal.aborted) return
      if (result.eligible && choosePlan(enterprisePlanCode, result.offer)) {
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
    plans, loadingPlans, plansError, retryPlans, choice, chosenPlan, setChoice: select, submit, chooseTrial, trialCheck,
  }
}
