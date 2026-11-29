import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Alert from '../../../components/ui/Alert.jsx'
import Button from '../../../components/ui/Button.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { paymentStatusPath, publicPaths } from '../../../constants/routePaths.js'
import { arrangements } from '../../subscriptions/services/subscriptionLifecycle.js'
import { useCheckout } from '../hooks/useCheckout.js'
import { canStartTrialVerification, paymentMethods } from '../services/paymentApi.js'
import PaymentErrorMessage from './PaymentErrorMessage.jsx'
import TrialPaymentSummary from './TrialPaymentSummary.jsx'

export default function TrialCheckoutForm({ organisationId, plan, offer, billingCycle, csrfToken, retryOf }) {
  const navigate = useNavigate()
  const checkout = useCheckout(organisationId, plan.code, billingCycle, csrfToken, { offerId: offer.offerId, retryOf })
  const { quote } = checkout
  const termsVersion = quote?.trial.offer.terms.version
  const consentKey = quote ? quote.quoteId + ':' + termsVersion : null
  const [consent, setConsent] = useState(null)
  const accepted = Boolean(consentKey && consent === consentKey)
  const available = canStartTrialVerification(quote)
  const unavailable = Boolean(quote && !available)
  const locked = checkout.submitting || checkout.unconfirmed

  async function submit(event) {
    event.preventDefault()
    if (!accepted || !available || !csrfToken || checkout.submitting) return
    const payment = await checkout.pay({
      arrangement: arrangements.trial,
      planCode: quote.planCode,
      billingCycle: quote.billingCycle,
      method: paymentMethods.card,
      // The customer is confirming the verification charge they were quoted,
      // not a zero. Sending 0 would be refused by the server as a price change.
      expectedAmountMinor: quote.trial.verification.amountMinor,
      quoteId: quote.quoteId,
      consent: { accepted: true, termsVersion },
    })
    if (payment) navigate(paymentStatusPath(organisationId, payment.paymentId))
  }

  return (
    <>
      <h1 tabIndex={-1}>Verify your payment method</h1>
      <p className="page-intro">Review the Enterprise trial and confirm the recurring billing terms.</p>
      <form className="registration-form" onSubmit={submit} aria-busy={checkout.loadingQuote || checkout.submitting}>
        <TrialPaymentSummary plan={plan} billingCycle={billingCycle} offer={offer} quote={quote} />
        {checkout.loadingQuote && <p className="flex items-center gap-2 text-sm" role="status">
          <Spinner label={null} /> Checking verification options…
        </p>}
        {unavailable && <Alert>Card verification for the free trial is currently unavailable. You can return to billing or check again.</Alert>}
        {available && (
          <label className="flex items-start gap-3 rounded-control border border-accent/30 p-4 text-sm">
            <Checkbox className="mt-1" checked={accepted} disabled={locked}
              onChange={event => setConsent(event.target.checked ? consentKey : null)} />
            <span>I authorise automatic billing at the amount and billing cycle shown after the trial expires.
              I can cancel automatic renewal before the first scheduled payment.</span>
          </label>
        )}
        <PaymentErrorMessage>{checkout.quoteError || checkout.error}</PaymentErrorMessage>
        <StepNavigation>
          {checkout.signInRequired || checkout.code === 'SIGN_IN_REQUIRED' ? <Button to={publicPaths.signIn}>Sign in</Button> :
            checkout.quoteError || unavailable || ['PRICE_CHANGED', 'TRIAL_QUOTE_EXPIRED', 'TRIAL_VERIFICATION_UNAVAILABLE', 'CONSENT_TERMS_CHANGED'].includes(checkout.code) ? (
              <Button variant="secondary" onClick={checkout.refreshQuote}>Check verification options</Button>
            ) : (
              <Button type="submit" disabled={!available || !accepted || !csrfToken || checkout.submitting}>
                {checkout.submitting ? 'Checking verification…' : checkout.unconfirmed ? 'Check verification request' :
                  'Verify Payment Method & Activate Free Trial'}
              </Button>
            )}
        </StepNavigation>
      </form>
    </>
  )
}
