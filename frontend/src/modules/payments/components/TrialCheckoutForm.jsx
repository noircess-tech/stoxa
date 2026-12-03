import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Alert from '../../../components/ui/Alert.jsx'
import Button from '../../../components/ui/Button.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { paymentStatusPath, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { arrangements } from '../../subscriptions/services/subscriptionLifecycle.js'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { useCheckout } from '../hooks/useCheckout.js'
import { canStartTrialVerification, paymentMethods } from '../services/paymentApi.js'
import { BillingIdentity, CheckoutHeading, PaystackSecurity } from './CheckoutDetails.jsx'
import PaymentErrorMessage from './PaymentErrorMessage.jsx'
import PaymentMethodIcon from './PaymentMethodIcon.jsx'
import TrialPaymentSummary from './TrialPaymentSummary.jsx'

export default function TrialCheckoutForm({ organisationId, plan, offer, billingCycle, csrfToken, retryOf, configurationQuote }) {
  const navigate = useNavigate()
  const { state: { organisation } } = useRegistration()
  const { state: { account } } = useAuth()
  const checkout = useCheckout(organisationId, plan.code, billingCycle, csrfToken, { offerId: offer.offerId, retryOf, configurationQuote })
  const { quote } = checkout
  const termsVersion = quote?.trial.offer.terms.version
  const consentKey = quote ? quote.quoteId + ':' + termsVersion + ':' + quote.amountMinor : null
  const [consent, setConsent] = useState(null)
  const accepted = Boolean(consentKey && consent === consentKey)
  const available = canStartTrialVerification(quote)
  const unavailable = Boolean(quote && !available)
  const locked = checkout.submitting || checkout.unconfirmed
  const needsReview = ['QUOTE_EXPIRED', 'QUOTE_CONFIRMATION_REQUIRED'].includes(checkout.code)

  async function submit(event) {
    event.preventDefault()
    if (!accepted || !available || !csrfToken || checkout.submitting || needsReview) return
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
    if (!payment) return
    const hosted = quote.methods.some(method => method.method === paymentMethods.card && method.checkoutExperience === 'HOSTED')
    if (hosted && payment.checkoutUrl) window.location.assign(payment.checkoutUrl)
    else navigate(paymentStatusPath(organisationId, payment.paymentId))
  }

  return (
    <>
      <CheckoutHeading trial />
      <form className="registration-form" onSubmit={submit} aria-busy={checkout.loadingQuote || checkout.submitting}>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid gap-3">
        <BillingIdentity organisation={organisation} email={organisation?.businessEmail ?? account?.email} />
        {checkout.loadingQuote && <p className="flex items-center gap-2 text-sm" role="status">
          <Spinner label={null} /> Checking verification options…
        </p>}
        {unavailable && <Alert>Card verification for the free trial is currently unavailable. You can return to billing or check again.</Alert>}
        {available && (
          <>
          <div className="flex items-center gap-3 rounded-control border border-accent bg-panel/75 p-3">
            <PaymentMethodIcon method={paymentMethods.card} />
            <div className="text-sm"><strong className="text-heading">Debit or credit card</strong>
              <p>Paystack verifies your card for the trial and eligible renewals.</p>
            </div>
          </div>
          <p className="text-sm text-body">The free trial requires card verification. To use other payment methods, return to billing and choose a paid subscription.</p>
          <label className="flex items-start gap-3 rounded-control border border-accent/30 p-4 text-sm">
            <Checkbox className="mt-1" checked={accepted} disabled={locked}
              onChange={event => setConsent(event.target.checked ? consentKey : null)} />
            <span>If automatic renewal is enabled, I authorize STOXA to charge my verified payment method for the selected subscription when my free trial ends,
              unless I cancel before the trial expiry date. <strong>{formatKes(quote.trial.recurringAmountMinor)} per {billingCycle === 'ANNUAL' ? 'year' : 'month'}.</strong></span>
          </label>
          </>
        )}
        <PaymentErrorMessage>{checkout.quoteError || checkout.error}</PaymentErrorMessage>
          </div>
          <div className="grid gap-3 lg:sticky lg:top-5">
        <TrialPaymentSummary plan={plan} billingCycle={billingCycle} offer={offer} quote={quote}
          configurationQuote={configurationQuote} verificationAvailable={available} />
          {checkout.signInRequired || checkout.code === 'SIGN_IN_REQUIRED' ? <Button to={publicPaths.signIn}>Sign in</Button> :
            needsReview ? <Button to={registrationPaths.planReview}>Review subscription</Button> :
              checkout.quoteError || unavailable || ['PRICE_CHANGED', 'TRIAL_QUOTE_EXPIRED', 'TRIAL_VERIFICATION_UNAVAILABLE', 'CONSENT_TERMS_CHANGED'].includes(checkout.code) ? (
              <Button variant="secondary" onClick={checkout.refreshQuote}>Check verification options</Button>
            ) : (
              <Button type="submit" disabled={!available || !accepted || !csrfToken || checkout.submitting}>
                {checkout.submitting ? 'Checking verification…' : checkout.unconfirmed ? 'Check verification request' :
                  'Verify card & start free trial'}
              </Button>
            )}
        <PaystackSecurity />
          </div>
        </div>
        <StepNavigation backTo={locked ? undefined : registrationPaths.billing} />
      </form>
    </>
  )
}
