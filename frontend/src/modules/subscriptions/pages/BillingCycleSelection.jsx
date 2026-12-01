import { useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import FormError from '../../../components/forms/FormError.jsx'
import Button from '../../../components/ui/Button.jsx'
import { paymentStatusPath, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import BillingCycleToggle from '../components/BillingCycleToggle.jsx'
import SubscriptionSummary from '../components/SubscriptionSummary.jsx'
import ConfigurationBillingCycle from '../components/ConfigurationBillingCycle.jsx'
import { emptyConfiguration, priceFor, reconcileConfiguration } from '../data/subscriptionConfiguration.js'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { billingCycles } from '../utils/pricingFormatter.js'

export default function BillingCycleSelection({ preferredPlan }) {
  const { selectedPlan, billingCycle, trialOffer, chooseBillingCycle } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const { active, activeCatalogue, catalogue, draft, saveDraft } = useSubscriptionConfiguration()
  const [cycle, setCycle] = useState(billingCycle ?? draft?.billingCycle ?? billingCycles.monthly)
  const configuredPlan = activeCatalogue?.plans.find(plan => plan.code === selectedPlan.code)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  const navigate = useNavigate()

  async function submit(event) {
    event.preventDefault()
    if (pending.current) return
    pending.current = true
    setSubmitting(true)
    setError('')
    try {
      await chooseBillingCycle(cycle, catalogue?.version)
      if (active) {
        const configuration = reconcileConfiguration(activeCatalogue,
          { ...(draft ?? emptyConfiguration(selectedPlan.code)), billingCycle: cycle }, selectedPlan.code)
        saveDraft(configuration)
      }
      navigate(withPreferredPlan(active ? registrationPaths.configuration : registrationPaths.checkout, preferredPlan?.code))
    } catch (failure) {
      if (failure.paymentId) {
        navigate(paymentStatusPath(organisation.organisationId, failure.paymentId))
        return
      }
      setError(failure.message || 'We couldn’t save your plan and billing cycle. Try again.')
    } finally {
      pending.current = false
      setSubmitting(false)
    }
  }

  return (
    <>
      <h1 tabIndex={-1}>{active ? 'Choose how you want to pay.' : 'Select billing cycle'}</h1>
      <p className="page-intro">Choose how often to pay for your <strong>{selectedPlan.name}</strong> plan{trialOffer ? ' after your free trial' : ''}.</p>
      <form className="registration-form" onSubmit={submit} aria-busy={submitting}>
        <fieldset className="grid gap-4" disabled={submitting}>
          {active ? <ConfigurationBillingCycle value={cycle} onChange={setCycle} /> :
            <BillingCycleToggle value={cycle} onChange={setCycle} annualDiscountBps={selectedPlan.annualDiscountBps} />}
          {configuredPlan && <p className="text-sm">{formatKes(priceFor(configuredPlan, cycle))} base price. All add-ons follow this billing cycle.</p>}
          <SubscriptionSummary plan={selectedPlan} cycle={cycle} trial={Boolean(trialOffer)} />
          {trialOffer && <p className="text-sm">The trial lasts {trialOffer.durationMonths} calendar months after activation.</p>}
        </fieldset>
        <FormError>{error}</FormError>
        <StepNavigation backTo={active && !submitting ? registrationPaths.plan : undefined}>
          <Button type="submit" disabled={submitting}>{submitting ? 'Saving billing cycle…' : active ? 'Continue to Configuration' : 'Continue to payment'}</Button>
        </StepNavigation>
      </form>
    </>
  )
}
