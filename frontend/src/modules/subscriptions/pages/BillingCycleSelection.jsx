import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import BillingCycleToggle from '../components/BillingCycleToggle.jsx'
import SubscriptionSummary from '../components/SubscriptionSummary.jsx'
import { billingCycles } from '../utils/pricingFormatter.js'

export default function BillingCycleSelection({ preferredPlan }) {
  const { selectedPlan, billingCycle, chooseBillingCycle } = useSubscription()
  const [cycle, setCycle] = useState(billingCycle ?? billingCycles.monthly)
  const navigate = useNavigate()

  function submit(event) {
    event.preventDefault()
    if (chooseBillingCycle(cycle)) {
      navigate(withPreferredPlan(registrationPaths.checkout, preferredPlan?.code))
    }
  }

  return (
    <>
      <h1 tabIndex={-1}>Select billing cycle</h1>
      <p className="page-intro">Choose how often to pay for your <strong>{selectedPlan.name}</strong> plan.</p>
      <form className="registration-form" onSubmit={submit}>
        <div className="grid gap-4">
          <BillingCycleToggle value={cycle} onChange={setCycle} annualDiscountBps={selectedPlan.annualDiscountBps} />
          <SubscriptionSummary plan={selectedPlan} cycle={cycle} />
        </div>
        <StepNavigation backTo={withPreferredPlan(registrationPaths.plan, preferredPlan?.code)}>
          <Button type="submit">Continue to payment</Button>
        </StepNavigation>
      </form>
    </>
  )
}
