import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import SubscriptionPlanCard from '../components/SubscriptionPlanCard.jsx'
import { useSelectSubscription } from '../hooks/useSelectSubscription.js'
import { enterprisePlanCode, trialMonths } from '../services/subscriptionLifecycle.js'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { billingCycles, getSubscriptionPrice } from '../utils/pricingFormatter.js'

export default function PlanSelection({ preferredPlan }) {
  const { state } = useRegistration()
  const { plans, loadingPlans, plansError, retryPlans, choice, chosenPlan, setChoice, submit, chooseTrial, trialCheck } =
    useSelectSubscription(preferredPlan)
  const enterprise = chosenPlan?.code === enterprisePlanCode ? chosenPlan : null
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
      <form className="registration-form" onSubmit={submit} aria-busy={loadingPlans || trialCheck.checking}>
        {plans.length > 0 && (
          <fieldset className="plan-grid" disabled={trialCheck.checking}>
            <legend className="sr-only">Subscription plans</legend>
            {plans.map(plan => (
              <SubscriptionPlanCard key={plan.code} plan={plan} selected={plan.code === choice} onSelect={setChoice} />
            ))}
          </fieldset>
        )}
        {enterprise && (
          <Card as="section" surface="raised" aria-labelledby="enterprise-trial-title">
            <h2 id="enterprise-trial-title" className="font-bold text-heading">Enterprise Pack free trial</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Try all included Enterprise modules and seats for {trialMonths} calendar months at KES 0.00.
              One trial per eligible organisation. A verified payment method and recurring billing consent are required.
            </p>
            <p className="mt-2 text-sm">
              After the trial, {formatKes(enterprise.monthlyPriceMinor)} monthly or{' '}
              {formatKes(getSubscriptionPrice(enterprise.monthlyPriceMinor, billingCycles.annual, enterprise.annualDiscountBps).totalMinor)} annually.
            </p>
            <Button className="mt-4" onClick={chooseTrial} disabled={trialCheck.checking}>
              {trialCheck.checking ? 'Checking eligibility…' : 'Start Free Trial'}
            </Button>
            <ErrorMessage className="mt-3">{trialCheck.error}</ErrorMessage>
          </Card>
        )}
        <StepNavigation backTo={trialCheck.checking ? undefined : backTo}>
          {plansError ? (
            <Button onClick={retryPlans}>Retry</Button>
          ) : (
            <Button type="submit" disabled={!chosenPlan || trialCheck.checking}>
              {enterprise ? 'Subscribe Now' : 'Continue to billing'}
            </Button>
          )}
        </StepNavigation>
      </form>
    </>
  )
}
