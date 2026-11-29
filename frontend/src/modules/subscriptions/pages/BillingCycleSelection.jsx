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
import { billingCycles } from '../utils/pricingFormatter.js'

export default function BillingCycleSelection({ preferredPlan }) {
  const { selectedPlan, billingCycle, trialOffer, chooseBillingCycle } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const [cycle, setCycle] = useState(billingCycle ?? billingCycles.monthly)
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
      await chooseBillingCycle(cycle)
      navigate(withPreferredPlan(registrationPaths.checkout, preferredPlan?.code))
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
      <h1 tabIndex={-1}>Select billing cycle</h1>
      <p className="page-intro">Choose how often to pay for your <strong>{selectedPlan.name}</strong> plan{trialOffer ? ' after your free trial' : ''}.</p>
      <form className="registration-form" onSubmit={submit} aria-busy={submitting}>
        <fieldset className="grid gap-4" disabled={submitting}>
          <BillingCycleToggle value={cycle} onChange={setCycle} annualDiscountBps={selectedPlan.annualDiscountBps} />
          <SubscriptionSummary plan={selectedPlan} cycle={cycle} trial={Boolean(trialOffer)} />
          {trialOffer && <p className="text-sm">{trialOffer.terms.trial}</p>}
        </fieldset>
        <FormError>{error}</FormError>
        <StepNavigation backTo={submitting ? undefined : withPreferredPlan(registrationPaths.plan, preferredPlan?.code)}>
          <Button type="submit" disabled={submitting}>{submitting ? 'Saving billing cycle…' : 'Continue to payment'}</Button>
        </StepNavigation>
      </form>
    </>
  )
}
