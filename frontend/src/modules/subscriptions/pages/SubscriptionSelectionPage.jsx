import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import SubscriptionPlanCard from '../components/SubscriptionPlanCard.jsx'
import { useSelectSubscription } from '../hooks/useSelectSubscription.js'

export default function PlanSelection({ preferredPlan }) {
  const { state } = useRegistration()
  const { plans, loadingPlans, plansError, retryPlans, choice, validChoice, setChoice, submit } = useSelectSubscription(preferredPlan)
  const backTo = withPreferredPlan(registrationPaths.organisationSuccess, preferredPlan?.code)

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
              <SubscriptionPlanCard key={plan.code} plan={plan} selected={plan.code === choice} onSelect={setChoice} />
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
