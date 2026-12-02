import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import ConfiguredPlanDetails from '../components/ConfiguredPlanDetails.jsx'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import SubscriptionPlanCard from '../components/SubscriptionPlanCard.jsx'
import { useSelectSubscription } from '../hooks/useSelectSubscription.js'
import { enterprisePlanCode, trialMonths, trialVerificationAmountMinor } from '../services/subscriptionLifecycle.js'
import { canPurchasePlan } from '../services/subscriptionPricingService.js'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { billingCycles, getSubscriptionPrice } from '../utils/pricingFormatter.js'

export default function PlanSelection({ preferredPlan, autoStartTrial = false }) {
  const { state } = useRegistration()
  const { activeCatalogue, publicCatalogue, draft } = useSubscriptionConfiguration()
  const { plans, loadingPlans, plansError, retryPlans, choice, chosenPlan, canContinue, setChoice, submit, chooseTrial, trialCheck } =
    useSelectSubscription(preferredPlan, { autoStartTrial })
  const enterprise = canContinue && chosenPlan?.code === enterprisePlanCode ? chosenPlan : null
  const trialVerificationKes = publicCatalogue?.trialVerificationAmountMinor === trialVerificationAmountMinor
    ? formatKes(trialVerificationAmountMinor) : null
  const configuredPlan = activeCatalogue?.plans.find(plan => plan.code === choice)
  const trialPlan = configuredPlan ?? enterprise

  return (
    <>
      <h1 tabIndex={-1}>{activeCatalogue ? "Choose your subscription." : "Choose a plan"}</h1>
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
            {plans.map(plan => {
              const configured = activeCatalogue?.plans.find(item => item.code === plan.code)
              const displayPlan = configured ? {
                ...plan, ...configured, includedUsers: configured.capacity.users,
                modules: activeCatalogue.modules.filter(module => configured.moduleCodes.includes(module.code))
                  .map(module => module.name),
              } : plan
              return <SubscriptionPlanCard key={plan.code} plan={displayPlan} selected={plan.code === choice} onSelect={setChoice}
                taxMode={activeCatalogue?.tax.mode} unavailable={!canPurchasePlan(activeCatalogue, plan.code, draft?.billingCycle)} />
            })}
          </fieldset>
        )}
        {configuredPlan && <Card as="section" surface="inset" className="space-y-3" aria-labelledby="capacity-heading">
          <h2 id="capacity-heading" className="font-bold text-heading">{configuredPlan.name} at a glance</h2>
          <ConfiguredPlanDetails catalogue={activeCatalogue} plan={configuredPlan} expandable={false} />
        </Card>}
        {enterprise && (
          <Card as="section" surface="raised" aria-labelledby="enterprise-trial-title">
            <h2 id="enterprise-trial-title" className="font-bold text-heading">Enterprise Pack free trial</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Try all included Enterprise modules and seats for {trialMonths} calendar months.
              {trialVerificationKes
                ? ' Card verification costs ' + trialVerificationKes + '.'
                : ' Checkout shows the card verification charge.'}
              One trial per eligible organisation. A verified payment method and recurring billing consent are required.
            </p>
            <p className="mt-2 text-sm">
              After the trial, {formatKes(trialPlan.monthlyPriceMinor)} monthly or{' '}
              {formatKes(trialPlan.annualPriceMinor ??
                getSubscriptionPrice(trialPlan.monthlyPriceMinor, billingCycles.annual, trialPlan.annualDiscountBps).totalMinor)} annually.
              {activeCatalogue?.tax.mode === 'EXCLUSIVE' && ' These base prices exclude VAT.'}
              {activeCatalogue?.tax.mode === 'INCLUSIVE' && ' These base prices include VAT.'}
            </p>
            <Button className="mt-4" onClick={chooseTrial} disabled={trialCheck.checking}>
              {trialCheck.checking ? 'Checking eligibility…' : 'Start Free Trial'}
            </Button>
            <ErrorMessage className="mt-3">{trialCheck.error}</ErrorMessage>
          </Card>
        )}
        <StepNavigation>
          {plansError ? (
            <Button onClick={retryPlans}>Retry</Button>
          ) : (
            <Button type="submit" disabled={!canContinue || trialCheck.checking}>
              {enterprise ? 'Subscribe Now' : 'Continue to billing'}
            </Button>
          )}
        </StepNavigation>
      </form>
    </>
  )
}
