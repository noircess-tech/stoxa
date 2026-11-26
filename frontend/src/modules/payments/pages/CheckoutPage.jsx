import FormActions from '../../../components/forms/FormActions.jsx'
import Button from '../../../components/ui/Button.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import SubscriptionSummary from '../../subscriptions/components/SubscriptionSummary.jsx'

export default function CheckoutPage({ preferredPlan }) {
  const { selectedPlan, billingCycle } = useSubscription()

  return (
    <>
      <h1 tabIndex={-1}>Payment</h1>
      <p className="page-intro">Review your selection below. Payment setup is pending.</p>
      <div className="mt-6">
        <SubscriptionSummary plan={selectedPlan} cycle={billingCycle} />
      </div>
      <FormActions>
        <Button variant="secondary" to={withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>Back to billing</Button>
      </FormActions>
    </>
  )
}
