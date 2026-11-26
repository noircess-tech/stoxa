import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'

export default function PlanSelection({ preferredPlan }) {
  const { state } = useRegistration()
  const { plans, selectedPlan, choosePlan } = useSubscription()
  const [selection, setChoice] = useState(null)
  const choice = selection ?? selectedPlan?.code ?? preferredPlan?.code ?? ''
  const navigate = useNavigate()

  function submit(event) {
    event.preventDefault()
    if (choosePlan(choice)) {
      navigate(withPreferredPlan(registrationPaths.billing, preferredPlan?.code))
    }
  }

  return (
    <>
      <h1 tabIndex={-1}>Choose a plan</h1>
      <p className="page-intro">Compare the plans for <strong>{state.organisation.name}</strong>.</p>
      <form className="registration-form" onSubmit={submit}>
        <fieldset className="plan-grid">
          <legend className="sr-only">Subscription plans</legend>
          {plans.map(plan => (
            <label key={plan.code} className="plan-card" data-selected={plan.code === choice}>
              <div className="plan-name">
                <span>{plan.name}</span>
                <input type="radio" name="plan" value={plan.code} checked={plan.code === choice}
                  aria-label={plan.name} onChange={() => setChoice(plan.code)} />
              </div>
              <div className="plan-price">{formatKes(plan.monthlyPriceMinor)}</div>
              <div className="plan-period">per month / organisation</div>
              <div className="plan-included">{plan.includedUsers} users · {plan.modules.length} modules</div>
              <span className="plan-modules">{plan.modules.join(', ')}</span>
            </label>
          ))}
        </fieldset>
        <StepNavigation backTo={withPreferredPlan(registrationPaths.organisationSuccess, preferredPlan?.code)}>
          <Button type="submit" disabled={!choice}>Continue to billing</Button>
        </StepNavigation>
      </form>
    </>
  )
}
