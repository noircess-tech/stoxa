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

export default function PaymentProcessingPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle } = useSubscription()
  const { payment, checking, error, signInRequired, checkAgain } = usePaymentStatus(organisationId, paymentId)
  const navigate = useNavigate()
  const trial = payment?.trial
  const pending = payment?.status === paymentStatuses.pending
  const expired = payment?.status === paymentStatuses.expired
  const failed = expired || payment?.status === paymentStatuses.failed || payment?.status === paymentStatuses.cancelled
  const confirmed = paymentVerified(payment)
  const owned = organisation?.organisationId === organisationId
  const canRetry = owned && selectedPlan && billingCycle && !checking && !error && canRetryPayment(payment)

  function retryPayment() {
    navigate(registrationPaths.checkout)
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
            <div>
              <dt className="text-sm">{trial ? 'Subscription fee' : 'Amount'}</dt>
              <dd className="font-semibold text-heading">{trial ? 'KES 0.00' : formatKes(payment.amountMinor)}</dd>
            </div>
            <div>
              <dt className="text-sm">Payment method</dt>
              <dd className="font-semibold text-heading">{paymentMethodLabels[payment.method]}</dd>
            </div>
            <PaymentReference paymentId={payment.paymentId} reference={payment.reference} />
          </dl>
          {pending && (!trial || trial.verificationStatus === 'AWAITING_CHECKOUT') &&
            <PaymentPendingPage payment={payment} preview={isOnboardingPreview} onPaymentUpdate={checkAgain} statusChecking={checking || Boolean(error)} />}
          {!trial && failed && <PaymentFailedPage expired={expired} cancelled={payment.status === paymentStatuses.cancelled} />}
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
