import { useParams } from 'react-router-dom'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import FormActions from '../../../components/forms/FormActions.jsx'
import Alert from '../../../components/ui/Alert.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { organisationDashboardPath, paymentStatusPath } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import { usePaymentStatus } from '../../payments/hooks/usePaymentStatus.js'
import { paymentStatuses } from '../../payments/services/paymentApi.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import OnboardingTimeline from '../components/OnboardingTimeline.jsx'

const postPaymentSteps = new Set([
  'ORGANISATION_PROFILE', 'BUSINESS_LOCATIONS', 'MODULE_CONFIGURATION', 'TEAM_INVITATIONS', 'REVIEW_SETUP',
])

export default function OnboardingStatusPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle } = useSubscription()
  const paymentStatus = usePaymentStatus(organisationId, paymentId)
  const confirmed = paymentStatus.payment?.status === paymentStatuses.confirmed
  const { progress, checking, unavailable, checkAgain } = useOnboardingProgress(confirmed ? organisationId : undefined,
    { pollUntilComplete: true })
  const step = progress?.nextStep
  const ready = step === 'COMPLETE'
  const preparingWorkspace = postPaymentSteps.has(step)
  const currentOrganisation = organisation?.organisationId === organisationId ? organisation : null
  const paymentPath = paymentStatusPath(organisationId, paymentId)

  if (!confirmed) {
    return (
      <>
        <h1 tabIndex={-1}>Organisation activation</h1>
        {paymentStatus.checking ? (
          <p role="status" className="mt-4 flex items-center gap-2 text-sm"><Spinner label={null} /> Checking payment confirmation…</p>
        ) : (
          <>
            <p className="page-intro">Activation starts after payment is confirmed.</p>
            <ErrorMessage className="mt-4">{paymentStatus.error}</ErrorMessage>
            <FormActions><Button to={paymentPath}>View payment status</Button></FormActions>
          </>
        )}
      </>
    )
  }

  const title = ready ? 'Workspace ready' : preparingWorkspace ? 'Preparing your workspace' : 'Activating your subscription'
  const completed = ready ? 3 : preparingWorkspace ? 2 : 1

  return (
    <>
      <h1 tabIndex={-1}>Organisation activation</h1>
      <p className="page-intro">{currentOrganisation?.name ?
        <>Track activation for <strong className="text-heading">{currentOrganisation.name}</strong>.</> :
        'Track your subscription activation and workspace setup.'}</p>
      <div className="mt-6 grid items-start gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card as="section" surface="inset" aria-labelledby="activation-title">
          <div aria-live="polite" aria-atomic="true" className="flex flex-wrap items-center justify-between gap-2.5">
            <h2 id="activation-title" className="text-lg font-bold text-heading">
              {unavailable ? 'Activation status unavailable' : title}
            </h2>
            {ready && <Badge tone="accent">Ready</Badge>}
          </div>
          <OnboardingTimeline completed={completed} updating={!unavailable} />
          {unavailable ? (
            <Alert tone="error" className="mt-4">We couldn’t load activation progress. Check status again to retry.</Alert>
          ) : (
            <p className="mt-4 text-sm text-body">
              {ready ? 'Your subscription is active and your workspace is ready.' : 'This page checks for updates automatically.'}
            </p>
          )}
        </Card>
        <Card as="section" surface="raised" aria-labelledby="activation-summary">
          <h2 id="activation-summary" className="font-bold text-heading">Subscription summary</h2>
          <dl className="mt-3 grid gap-2.5 text-sm">
            {currentOrganisation && selectedPlan && <>
              <div className="flex flex-wrap justify-between gap-x-3">
                <dt>Plan</dt><dd className="font-semibold text-heading">{selectedPlan.name}</dd>
              </div>
              <div className="flex flex-wrap justify-between gap-x-3">
                <dt>Billing cycle</dt><dd className="font-semibold text-heading">
                  {billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'}
                </dd>
              </div>
            </>}
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>Amount paid</dt><dd className="font-semibold text-heading">{formatKes(paymentStatus.payment.amountMinor)}</dd>
            </div>
          </dl>
        </Card>
      </div>
      <FormActions className="flex-wrap">
        <Button variant="secondary" to={paymentPath}>View payment</Button>
        {ready ? <Button to={organisationDashboardPath(organisationId)}>Go to dashboard</Button> : (
          <Button onClick={checkAgain} disabled={checking}>{checking ? 'Checking status…' : 'Check status'}</Button>
        )}
      </FormActions>
    </>
  )
}
