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
import RetryPaymentButton from '../components/RetryPaymentButton.jsx'
import { clearSavedPayment } from '../hooks/useCheckout.js'
import { usePaymentStatus } from '../hooks/usePaymentStatus.js'
import { paymentMethodLabels, paymentStatuses } from '../services/paymentApi.js'
import PaymentFailedPage from './PaymentFailedPage.jsx'
import PaymentPendingPage from './PaymentPendingPage.jsx'
import PaymentSuccessPage from './PaymentSuccessPage.jsx'

export default function PaymentProcessingPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle } = useSubscription()
  const { payment, checking, error, signInRequired, checkAgain } = usePaymentStatus(organisationId, paymentId)
  const navigate = useNavigate()
  const pending = payment?.status === paymentStatuses.pending
  const expired = payment?.status === paymentStatuses.expired
  const retryable = expired || payment?.status === paymentStatuses.failed
  const confirmed = payment?.status === paymentStatuses.confirmed
  const canRetry = organisation?.organisationId === organisationId && selectedPlan && billingCycle

  function retryPayment() {
    clearSavedPayment(organisationId, paymentId)
    navigate(registrationPaths.checkout, { replace: true })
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
          <PaymentStatusIndicator status={payment.status} />
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm">Amount</dt>
              <dd className="font-semibold text-heading">{formatKes(payment.amountMinor)}</dd>
            </div>
            <div>
              <dt className="text-sm">Payment method</dt>
              <dd className="font-semibold text-heading">{paymentMethodLabels[payment.method]}</dd>
            </div>
            <PaymentReference paymentId={payment.paymentId} reference={payment.reference} />
          </dl>
          {pending && <PaymentPendingPage payment={payment} preview={isOnboardingPreview} onPaymentUpdate={checkAgain} onDeclined={checkAgain} />}
          {retryable && <PaymentFailedPage expired={expired} />}
          {confirmed && <PaymentSuccessPage />}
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
            {retryable && <RetryPaymentButton onRetry={retryPayment} canRetry={canRetry} />}
            {(pending || error) && <Button variant="secondary" disabled={checking} onClick={checkAgain}>Check again</Button>}
            {confirmed && <Button to={activationStatusPath(organisationId, paymentId)}>Continue to activation</Button>}
          </>
        )}
      </FormActions>
    </>
  )
}
