import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'

export default function PlanSelection({ preferredPlan }) {
  const { state } = useRegistration()
  const { plans, loadingPlans, plansError, retryPlans, selectedPlan, choosePlan } = useSubscription()
  const [selection, setChoice] = useState(null)
  const choice = selection ?? selectedPlan?.code ?? preferredPlan?.code ?? ''
  const validChoice = plans.some(plan => plan.code === choice)
  const backTo = withPreferredPlan(registrationPaths.organisationSuccess, preferredPlan?.code)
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
      <p className="page-intro">Compare the plans for <strong>{state.organisation.name || 'your organisation'}</strong>.</p>
      {loadingPlans && (
        <p className="mt-6 flex items-center gap-2 text-sm" role="status">
          <Spinner label={null} /> Loading subscription plans…
        </p>
      )}
      {plansError && <ErrorMessage className="mt-6">{plansError}</ErrorMessage>}
      {!loadingPlans && !plansError && plans.length === 0 && (
        <p className="mt-6 text-sm" role="status">There are no published subscription plans at the moment.</p>
      )}
      <form className="registration-form" onSubmit={submit} aria-busy={loadingPlans}>
        {plans.length > 0 && (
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
        )}
        <StepNavigation backTo={backTo}>
          {plansError ? (
            <Button onClick={retryPlans}>Retry</Button>
          ) : (
            <Button type="submit" disabled={!validChoice}>Continue to billing</Button>
          )}
        </StepNavigation>
      </form>
    </>
  )
}
