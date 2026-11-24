import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatKes, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'

export default function PlanSelection({ preferredPlan }) {
  const { state, choosePlan } = useRegistration()
  const [selection, setChoice] = useState(null)
  const choice = selection ?? state.selectedPlan ?? preferredPlan?.code ?? ''
  const savedPlan = previewPlans.find(plan => plan.code === state.selectedPlan && plan.code === choice)

  return (
    <>
      <h1>Choose a plan</h1>
      <p className="page-intro">Compare the plans for <strong>{state.organisation.name}</strong>.</p>
      <form className="registration-form" onSubmit={event => {
        event.preventDefault()
        choosePlan(choice)
      }}>
        <fieldset className="plan-grid">
          <legend className="sr-only">Subscription plans</legend>
          {previewPlans.map(plan => (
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
        {savedPlan && <p className="success-note" role="status">{savedPlan.name} selected for this preview.</p>}
        <div className="registration-actions">
          <Link className="secondary-action" to={withPreferredPlan(registrationPaths.organisation, preferredPlan?.code)}>Back</Link>
          <button className="primary-action" type="submit" disabled={!choice || Boolean(savedPlan)}>Save plan choice</button>
        </div>
      </form>
    </>
  )
}
