import { Link, useNavigate, useParams } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import FormActions from '../../../components/forms/FormActions.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { activationStatusPath, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { finishPreviewPayment } from '../../onboarding-preview/previewApi.js'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import CardCheckoutLauncher from '../components/CardCheckoutLauncher.jsx'
import { clearSavedPayment } from '../hooks/useCheckout.js'
import { usePaymentStatus } from '../hooks/usePaymentStatus.js'
import { paymentMethods, paymentStatuses } from '../services/paymentApi.js'

const statusText = {
  [paymentStatuses.pending]: 'Payment pending',
  [paymentStatuses.confirmed]: 'Payment confirmed',
  [paymentStatuses.failed]: 'Payment failed',
}

export default function PaymentProcessingPage() {
  const { organisationId, paymentId } = useParams()
  const { state: { organisation } } = useRegistration()
  const { selectedPlan, billingCycle } = useSubscription()
  const { payment, checking, error, signInRequired, checkAgain } = usePaymentStatus(organisationId, paymentId)
  const navigate = useNavigate()
  const pending = payment?.status === paymentStatuses.pending
  const failed = payment?.status === paymentStatuses.failed
  const confirmed = payment?.status === paymentStatuses.confirmed
  const card = payment?.method === paymentMethods.card
  const canRetry = organisation?.organisationId === organisationId && selectedPlan && billingCycle

  function retryPayment() {
    clearSavedPayment(organisationId, paymentId)
    navigate(registrationPaths.checkout, { replace: true })
  }

  function simulate(status) {
    finishPreviewPayment(paymentId, status)
    checkAgain()
  }

  return (
    <>
      <h1 tabIndex={-1}>Payment status</h1>
      {checking && (
        <p className="mt-4 flex items-center gap-2 text-sm" role="status">
          <Spinner label={null} /> Checking payment…
        </p>
      )}
      <ErrorMessage className="mt-4">{error}</ErrorMessage>
      {payment && (
        <Card surface="inset" className="mt-6">
          <div role="status">
            <Badge tone={confirmed ? 'accent' : 'neutral'}>{statusText[payment.status]}</Badge>
          </div>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm">Amount</dt>
              <dd className="font-semibold text-heading">{formatKes(payment.amountMinor)}</dd>
            </div>
            <div>
              <dt className="text-sm">Payment reference</dt>
              <dd className="wrap-anywhere font-mono text-sm text-heading">{payment.paymentId}</dd>
            </div>
          </dl>
          {pending && (
            <p className="mt-4 text-sm">
              {isOnboardingPreview ? 'Choose a sample outcome to see confirmation or retry.' :
                <>{card ? 'Complete payment on the provider’s checkout page.' : 'Approve the M-Pesa prompt on your phone.'}{' '}This page checks for confirmation automatically.</>}
            </p>
          )}
          {failed && <p className="mt-4 text-sm">You can retry or choose another payment method.</p>}
          {confirmed && <p className="mt-4 text-sm">{isOnboardingPreview ?
            'Continue to check subscription activation and workspace setup.' : 'Keep this reference for your organisation’s records.'}</p>}
        </Card>
      )}
      <FormActions className="flex-wrap">
        {signInRequired || (failed && !canRetry) ? (
          <Button to={publicPaths.signIn}>Sign in</Button>
        ) : (
          <>
            {pending && isOnboardingPreview && (
              <>
                <Button onClick={() => simulate(paymentStatuses.confirmed)}>Confirm sample payment</Button>
                <Button variant="secondary" onClick={() => simulate(paymentStatuses.failed)}>Simulate failure</Button>
              </>
            )}
            {pending && !isOnboardingPreview && card && payment.checkoutUrl && <CardCheckoutLauncher url={payment.checkoutUrl} />}
            {failed && <Button onClick={retryPayment}>Retry payment</Button>}
            {(pending || error) && <Button variant="secondary" disabled={checking} onClick={checkAgain}>Check again</Button>}
            {confirmed && (isOnboardingPreview ?
              <Button to={activationStatusPath(organisationId, paymentId)}>Continue to activation</Button> :
              <Link className="text-action" to={publicPaths.home}>Back to STOXA</Link>)}
          </>
        )}
      </FormActions>
    </>
  )
}
