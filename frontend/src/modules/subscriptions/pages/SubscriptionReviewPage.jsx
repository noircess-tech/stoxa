import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import SubscriptionSummary from '../components/SubscriptionSummary.jsx'
import UserSeatIndicator from '../components/UserSeatIndicator.jsx'

export default function SubscriptionReviewPage({ preferredPlan }) {
  const { selectedPlan, billingCycle, trialOffer } = useSubscription()

  return (
    <>
      <h1 tabIndex={-1}>Review your subscription</h1>
      <p className="page-intro"><UserSeatIndicator users={selectedPlan.includedUsers} /> included with {selectedPlan.name}.</p>
      <div className="registration-form">
        <SubscriptionSummary plan={selectedPlan} cycle={billingCycle} trial={Boolean(trialOffer)} />
        <StepNavigation backTo={withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>
          <Button to={withPreferredPlan(registrationPaths.checkout, preferredPlan?.code)}>Continue to payment</Button>
        </StepNavigation>
      </div>
    </>
  )
}
