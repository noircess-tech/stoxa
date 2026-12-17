import { domAnimation, LazyMotion } from 'framer-motion'
import { formatKes, previewPlans } from '../../../../../shared/onboarding/plans.mjs'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import PricingCard from '../../landing/components/PricingCard.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import PlanAtAGlance from '../components/PlanAtAGlance.jsx'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { useSelectSubscription } from '../hooks/useSelectSubscription.js'
import { enterprisePlanCode, trialMonths, trialVerificationAmountMinor } from '../services/subscriptionLifecycle.js'
import { canPurchasePlan } from '../services/subscriptionPricingService.js'
import { billingCycles, getSubscriptionPrice } from '../utils/pricingFormatter.js'

export default function PlanSelection({ preferredPlan, autoStartTrial = false }) {
  const { state } = useRegistration()
  const { billingCycle } = useSubscription()
  const { activeCatalogue, publicCatalogue, draft } = useSubscriptionConfiguration()
  const { plans, loadingPlans, plansError, retryPlans, choice, chosenPlan, canContinue, setChoice, submit, chooseTrial, trialCheck } =
    useSelectSubscription(preferredPlan, { autoStartTrial })
  const enterprise = canContinue && chosenPlan?.code === enterprisePlanCode ? chosenPlan : null
  const trialPublished = publicCatalogue?.trialOffer?.enabled === true
  const trialVerificationKes = publicCatalogue?.trialVerificationAmountMinor === trialVerificationAmountMinor
    ? formatKes(trialVerificationAmountMinor) : null
  const configuredPlan = activeCatalogue?.plans.find(plan => plan.code === choice)
  const trialPlan = configuredPlan ?? enterprise
  const displayCycle = draft?.billingCycle ?? billingCycle ?? billingCycles.monthly
  const displayPlans = plans.map(plan => {
    const details = publicCatalogue?.plans.find(item => item.code === plan.code) ?? plan
    return { ...details, audience: details.audience ?? previewPlans.find(item => item.code === plan.code)?.audience }
  })

  function navigatePlanRadio(event) {
    if (!['ArrowRight','ArrowDown','ArrowLeft','ArrowUp','Home','End'].includes(event.key)) return
    if (!(event.target instanceof HTMLInputElement) || event.target.type !== 'radio' || event.target.name !== 'plan') return
    const enabled = Array.from(event.currentTarget.querySelectorAll('input[type="radio"][name="plan"]:not(:disabled)'))
    const index = enabled.indexOf(event.target)
    if (index < 0 || !enabled.length) return
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? enabled.length - 1
      : (index + (['ArrowRight','ArrowDown'].includes(event.key) ? 1 : -1) + enabled.length) % enabled.length
    event.preventDefault()
    setChoice(enabled[next].value)
    enabled[next].focus({ preventScroll: true })
  }

  return (
    <>
      <h1 tabIndex={-1} className="focus:outline-none">{activeCatalogue ? 'Choose your subscription.' : 'Choose a plan'}</h1>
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
          <fieldset className="@container min-w-0" disabled={trialCheck.checking} onKeyDown={navigatePlanRadio}>
            <legend className="sr-only">Subscription plans</legend>
            <h2 className="sr-only">Compare subscription plans</h2>
            <LazyMotion features={domAnimation}>
              <div className="grid gap-4 @min-[31rem]:grid-cols-2 @min-[54rem]:grid-cols-4">
                {displayPlans.map(plan => {
                  const unavailable = !canPurchasePlan(activeCatalogue, plan.code, displayCycle)
                  return <PricingCard key={plan.code} plan={plan} catalogueModules={publicCatalogue?.modules}
                    annual={displayCycle === billingCycles.annual} taxMode={activeCatalogue?.tax.mode}
                    selection={{ selected: plan.code === choice,
                      onSelect: setChoice, disabled: trialCheck.checking || unavailable, unavailable }} />
                })}
              </div>
            </LazyMotion>
          </fieldset>
        )}
        {displayPlans.length > 0 && <PlanAtAGlance plan={displayPlans.find(plan => plan.code === choice)} cycle={displayCycle} />}
        {enterprise && trialPublished && (
          <Card as="section" surface="raised" aria-labelledby="enterprise-trial-title">
            <h2 id="enterprise-trial-title" className="font-bold text-heading">Enterprise Pack free trial</h2>
            <p className="mt-2 text-sm leading-relaxed">
              Try all included Enterprise modules and seats for {trialMonths} calendar {trialMonths === 1 ? 'month' : 'months'}.
              {trialVerificationKes
                ? ' Payment-method verification costs ' + trialVerificationKes + '.'
                : ' Checkout shows the payment-method verification charge.'}
              {' '}One trial per eligible organisation. A confirmed verification payment is required. Renewal depends on the payment method and the terms you accept.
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
