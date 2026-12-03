import { useNavigate, useParams } from 'react-router-dom'
import FormActions from '../../../components/forms/FormActions.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { activationStatusPath, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import PaymentErrorMessage from '../components/PaymentErrorMessage.jsx'
import PaymentReference from '../components/PaymentReference.jsx'
import PaymentStatusIndicator from '../components/PaymentStatusIndicator.jsx'
import TrialPaymentMilestones, { OrganisationPaymentMilestone } from '../components/TrialPaymentMilestones.jsx'
import RetryPaymentButton from '../components/RetryPaymentButton.jsx'
import { usePaymentStatus } from '../hooks/usePaymentStatus.js'
import { canRetryPayment, paymentInProgress, paymentMethodLabels, paymentStatuses, paymentVerified } from '../services/paymentApi.js'
import PaymentFailedPage from './PaymentFailedPage.jsx'
import PaymentPendingPage from './PaymentPendingPage.jsx'
import PaymentSuccessPage from './PaymentSuccessPage.jsx'

const paymentDate = new Intl.DateTimeFormat('en-KE', { dateStyle: 'medium', timeZone: 'Africa/Nairobi' })

export default function PaymentProcessingPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle, configurationStage } = useSubscription()
  const { active } = useSubscriptionConfiguration()
  const configured = active || Boolean(configurationStage)
  const { payment, checking, error, signInRequired, checkAgain } = usePaymentStatus(organisationId, paymentId)
  const navigate = useNavigate()
  const trial = payment?.trial
  const pending = payment?.status === paymentStatuses.pending
  const expired = payment?.status === paymentStatuses.expired
  const failed = expired || payment?.status === paymentStatuses.failed || payment?.status === paymentStatuses.cancelled
  const confirmed = paymentVerified(payment)
  const owned = organisation?.organisationId === organisationId
  /**
   * A trial retry restarts the trial, not a paid payment.
   *
   * The billing cycle of a trial is chosen on the trial's own checkout, and the
   * arrangement is held in the client's draft. Requiring selectedPlan and
   * billingCycle here disabled the only route back after an expired attempt,
   * because a trial never saved a billing cycle -- so "Retry payment" was
   * missing from exactly the page that needs it.
   */
  const canRetry = owned && !checking && !error && canRetryPayment(payment) &&
    (trial || Boolean(selectedPlan && billingCycle))

  function retryPayment() {
    /**
     * A retry of a trial goes back to the plan page, not straight to checkout.
     *
     * The trial terms live in this tab's draft, and a direct reload of the
     * checkout would put it back into its paid branch -- the same way the trial
     * was lost the first time. The plan page re-asks the server for eligibility
     * and rebuilds the draft from the offer the server is currently standing
     * behind, so a retry cannot reuse terms that have since been withdrawn.
     */
    navigate(trial ? registrationPaths.plan : registrationPaths.checkout)
  }

  async function simulate(status) {
    if (import.meta.env.DEV && isOnboardingPreview) {
      const { finishPreviewPayment } = await import('../../onboarding-preview/previewApi.js')
      finishPreviewPayment(paymentId, status)
      checkAgain()
    }
  }

  return (
    <>
      <h1 tabIndex={-1}>Payment status</h1>
      {checking && (
        <p className="mt-4 flex items-center gap-2 text-sm" role="status">
          <Spinner label={null} /> Checking payment…
        </p>
      )}
      <PaymentErrorMessage className="mt-4">{error}</PaymentErrorMessage>
      {payment && (
        <Card surface="inset" className="mt-6">
          {trial ? <TrialPaymentMilestones trial={trial} /> : <PaymentStatusIndicator status={payment.status} />}
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            {owned && organisation.name && <div>
              <dt className="text-sm">Organisation</dt>
              <dd className="wrap-anywhere font-semibold text-heading">{organisation.name}</dd>
            </div>}
            {(payment.planName || owned && selectedPlan?.name) && <div>
              <dt className="text-sm">Subscription plan</dt>
              <dd className="font-semibold text-heading">{payment.planName ?? selectedPlan?.name}</dd>
            </div>}
            <div>
              <dt className="text-sm">{trial ? 'Verification charge' : 'Amount'}</dt>
              <dd className="font-semibold text-heading">
                {trial ? formatKes(trial.verificationAmountMinor) : formatKes(payment.amountMinor)}
              </dd>
            </div>
            <div>
              <dt className="text-sm">Payment method</dt>
              <dd className="font-semibold text-heading">{paymentMethodLabels[payment.method]}</dd>
            </div>
            <PaymentReference paymentId={payment.paymentId} reference={payment.reference} />
            {payment.createdAt && <div>
              <dt className="text-sm">Transaction date</dt>
              <dd className="font-semibold text-heading">{paymentDate.format(new Date(payment.createdAt))}</dd>
            </div>}
          </dl>
          {pending && (!trial || ['AWAITING_CHECKOUT', 'PENDING'].includes(trial.verificationStatus)) &&
            <PaymentPendingPage payment={payment} preview={isOnboardingPreview} onPaymentUpdate={checkAgain} statusChecking={checking || Boolean(error)} />}
          {failed && <PaymentFailedPage expired={expired} cancelled={payment.status === paymentStatuses.cancelled} />}
          {!trial && payment.status === paymentStatuses.processing && (
            <p role="status" className="mt-3 flex items-center gap-2 text-sm"><Spinner label={null} /> Waiting for Paystack to finish processing the payment.</p>
          )}
          {!trial && confirmed && (payment.organisationStatus ? <div className="mt-4">
            <OrganisationPaymentMilestone status={payment.organisationStatus} />
          </div> : <PaymentSuccessPage />)}
        </Card>
      )}
      <FormActions className="flex-wrap">
        {signInRequired ? (
          <Button to={publicPaths.signIn}>Sign in</Button>
        ) : (
          <>
            {import.meta.env.DEV && pending && isOnboardingPreview && (
              <>
                <Button onClick={() => simulate(paymentStatuses.confirmed)}>Confirm sample payment</Button>
                <Button variant="secondary" onClick={() => simulate(paymentStatuses.failed)}>Simulate failure</Button>
                <Button variant="secondary" onClick={() => simulate(paymentStatuses.expired)}>Simulate expiry</Button>
              </>
            )}
            {canRetry && <RetryPaymentButton onRetry={retryPayment} canRetry />}
            {owned && failed && !checking && !error && selectedPlan && billingCycle && !paymentInProgress(payment) && (
              <Button variant="secondary" to={registrationPaths.checkout}>Back to checkout</Button>
            )}
            {configured && owned && failed && !checking && !error && !paymentInProgress(payment) && (
              <Button variant="secondary" to={registrationPaths.planReview}>Back to Review</Button>
            )}
            {(paymentInProgress(payment) || error || trial) && <Button variant="secondary" disabled={checking} onClick={checkAgain}>Check again</Button>}
            {/**
              * An escape hatch, because an expired payment used to be a dead end.
              *
              * Retry is refused once the approval window closes, so the only
              * control on screen did nothing and there was no way back to plan
              * selection without editing the URL. A finished attempt is not a
              * reason to trap someone on its status page.
              */}
            {!confirmed && !paymentInProgress(payment) && (
              <Button variant="secondary" to={registrationPaths.plan}>Choose a different plan</Button>
            )}
            {confirmed && !error && <Button to={activationStatusPath(organisationId, paymentId)}>Continue to activation</Button>}
          </>
        )}
      </FormActions>
    </>
  )
}
