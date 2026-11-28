import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'

export function useSelectSubscription(preferredPlan) {
  const { plans, loadingPlans, plansError, retryPlans, selectedPlan, choosePlan } = useSubscription()
  const [selection, setChoice] = useState(null)
  const navigate = useNavigate()
  const choice = selection ?? selectedPlan?.code ?? preferredPlan?.code ?? ''
  const validChoice = plans.some(plan => plan.code === choice)

  function submit(event) {
    event.preventDefault()
    if (choosePlan(choice)) navigate(withPreferredPlan(registrationPaths.billing, preferredPlan?.code))
  }

  return { plans, loadingPlans, plansError, retryPlans, choice, validChoice, setChoice, submit }
}
