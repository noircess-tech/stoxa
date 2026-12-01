import { useParams } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import FormActions from '../../../components/forms/FormActions.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { paymentStatusPath } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import RenewalDateCard from '../../subscriptions/components/RenewalDateCard.jsx'
import TrialPaymentMilestones, { OrganisationPaymentMilestone } from '../../payments/components/TrialPaymentMilestones.jsx'
import EntitlementsSummary from '../components/EntitlementsSummary.jsx'
import NextActionButton from '../components/NextActionButton.jsx'
import SubscriptionDetailsCard from '../components/SubscriptionDetailsCard.jsx'
import { useActivationStatus } from '../hooks/useActivationStatus.js'
import SubscriptionActivatedPage from './SubscriptionActivatedPage.jsx'
import WorkspacePendingPage from './WorkspacePendingPage.jsx'

export default function OnboardingStatusPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle } = useSubscription()
  const { active } = useSubscriptionConfiguration()
  const { paymentStatus, confirmed, ready, preparing, completed, checking, unavailable, checkAgain, subscription } =
    useActivationStatus(organisationId, paymentId)
  const currentOrganisation = organisation?.organisationId === organisationId ? organisation : null
  const paymentPath = paymentStatusPath(organisationId, paymentId)
  const trial = paymentStatus.payment?.trial
  const failed = paymentStatus.payment?.organisationStatus === 'FAILED'

  if (!confirmed) {
    return (
      <>
        <h1 tabIndex={-1}>Organisation activation</h1>
        {paymentStatus.checking ? (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm"><Spinner label={null} /> Checking payment confirmation…</p>
        ) : (
          <>
            <p className="page-intro">Activation starts after STOXA confirms your payment or trial verification.</p>
            <ErrorMessage className="mt-4">{paymentStatus.error}</ErrorMessage>
            <FormActions><Button to={paymentPath}>View payment status</Button></FormActions>
          </>
        )}
      </>
    )
  }

  return (
    <>
      <h1 tabIndex={-1}>{active && !failed
        ? ready ? 'Welcome to STOXA.' : 'Setting up your workspace.'
        : 'Organisation activation'}</h1>
      <p className="page-intro">{currentOrganisation?.name ?
        <>Track activation for <strong className="text-heading">{currentOrganisation.name}</strong>.</> :
        'Track your subscription activation and workspace setup.'}</p>
      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        {trial ? <TrialPaymentMilestones trial={trial} /> : ready ? <SubscriptionActivatedPage completed={completed} /> : failed ? (
          <OrganisationPaymentMilestone status="FAILED" />
        ) : (
          <WorkspacePendingPage preparing={preparing} completed={completed} unavailable={unavailable} />
        )}
        <div className="grid gap-4">
          <SubscriptionDetailsCard planName={subscription?.planName ?? (currentOrganisation && selectedPlan?.name)}
            billingCycle={subscription?.billingCycle ?? (currentOrganisation && billingCycle)}
            amountMinor={paymentStatus.payment.amountMinor} trial={Boolean(trial)} />
          <RenewalDateCard renewsAt={subscription?.renewsAt} />
        </div>
      </div>
      <EntitlementsSummary subscription={subscription} />
      <FormActions className="flex-wrap">
        <Button variant="secondary" to={paymentPath}>View payment</Button>
        <NextActionButton organisationId={organisationId} ready={ready} checking={checking} checkAgain={checkAgain}
          label={active ? "Enter Your Workspace" : undefined} />
      </FormActions>
    </>
  )
}
