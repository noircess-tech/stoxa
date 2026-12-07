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
import MpesaPaymentForm, { normalizeMpesaPhone } from './MpesaPaymentForm.jsx'
import MpesaTillPaymentForm, { normalizeTillNumber } from './MpesaTillPaymentForm.jsx'
import PaymentErrorMessage from './PaymentErrorMessage.jsx'
import PaymentMethodSelector from './PaymentMethodSelector.jsx'
import TrialPaymentSummary from './TrialPaymentSummary.jsx'

const submitLabels = {
  [paymentMethods.card]: 'Verify card and start free trial',
  [paymentMethods.mpesa]: 'Verify with M-PESA',
  [paymentMethods.till]: 'Verify with M-PESA Till',
  [paymentMethods.pesalink]: 'Verify with PesaLink',
}

export default function TrialCheckoutForm({ organisationId, plan, offer, billingCycle, csrfToken, retryOf, configurationQuote, catalogue }) {
  const navigate = useNavigate()
  const { state: { organisation } } = useRegistration()
  const { state: { account } } = useAuth()
  const checkout = useCheckout(organisationId, plan.code, billingCycle, csrfToken, { offerId: offer.offerId, retryOf, configurationQuote })
  const { quote } = checkout
  const [selectedMethod, setSelectedMethod] = useState(null)
  const [phone, setPhone] = useState(account?.phoneNumber ?? '')
  const [till, setTill] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [consent, setConsent] = useState(null)
  const method = quote?.methods.some(option => option.method === selectedMethod && option.available) ? selectedMethod : null
  const hosted = quote?.methods.find(option => option.method === method)?.checkoutExperience === 'HOSTED'
  const termsVersion = quote?.trial.offer.terms.version
  const consentKey = method && quote ? [quote.quoteId, termsVersion, quote.amountMinor, method].join(':') : null
  const accepted = Boolean(consentKey && consent === consentKey)
  const available = canStartTrialVerification(quote)
  const unavailable = Boolean(quote && !available)
  const locked = checkout.submitting || checkout.unconfirmed
  const needsReview = ['QUOTE_EXPIRED', 'QUOTE_CONFIRMATION_REQUIRED'].includes(checkout.code)
  const shouldRefresh = ['PRICE_CHANGED', 'TRIAL_QUOTE_EXPIRED', 'TRIAL_VERIFICATION_UNAVAILABLE', 'CONSENT_TERMS_CHANGED', 'PAYMENT_METHOD_UNAVAILABLE'].includes(checkout.code)
  const signInRequired = checkout.signInRequired || checkout.code === 'SIGN_IN_REQUIRED'

  function chooseMethod(value) {
    setSelectedMethod(value)
    setFieldError('')
    setConsent(null)
  }

  async function submit(event) {
    event.preventDefault()
    if (!accepted || !available || !method || !csrfToken || checkout.submitting || needsReview || shouldRefresh || signInRequired) return
    const details = {
      arrangement: arrangements.trial,
      planCode: quote.planCode,
      billingCycle: quote.billingCycle,
      method,
      // The customer confirms the quoted KES 50 charge, never a zero-amount request.
      expectedAmountMinor: quote.trial.verification.amountMinor,
      quoteId: quote.quoteId,
      consent: { accepted: true, termsVersion },
    }
    if (!hosted && method === paymentMethods.mpesa) {
      details.phoneNumber = normalizeMpesaPhone(phone)
      if (!details.phoneNumber) {
        setFieldError('Enter a valid Kenyan mobile number.')
        event.currentTarget.elements.namedItem('mpesaPhone')?.focus()
        return
      }
    }
    if (!hosted && method === paymentMethods.till) {
      details.tillNumber = normalizeTillNumber(till)
      if (!details.tillNumber) {
        setFieldError('Enter the business Till number using digits only.')
        event.currentTarget.elements.namedItem('tillNumber')?.focus()
        return
      }
    }
    const payment = await checkout.pay(details)
    if (!payment) return
    if (hosted && payment.checkoutUrl) window.location.assign(payment.checkoutUrl)
    else navigate(paymentStatusPath(organisationId, payment.paymentId))
  }

  return (
    <>
      <CheckoutHeading trial />
      <form className="registration-form" onSubmit={submit} noValidate aria-busy={checkout.loadingQuote || checkout.submitting}>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 gap-4">
            <BillingIdentity organisation={organisation} email={quote?.billingEmail ?? organisation?.businessEmail ?? account?.email} />
            <PaymentMethodSelector value={method} methods={quote?.methods} disabled={locked || !quote || shouldRefresh}
              onChange={chooseMethod} />
            {method === paymentMethods.mpesa && !hosted && <MpesaPaymentForm value={phone} disabled={locked} error={fieldError}
              onChange={value => { setPhone(value); setFieldError('') }} />}
            {method === paymentMethods.till && !hosted && <MpesaTillPaymentForm value={till} disabled={locked} error={fieldError}
              onChange={value => { setTill(value); setFieldError('') }} />}
            {method === paymentMethods.pesalink && !hosted && <p className="text-sm leading-relaxed text-body">
              After starting verification, use the temporary account and narration shown on the payment status page to make a PesaLink transfer.
            </p>}
            {method === paymentMethods.card && !hosted && <p className="text-sm leading-relaxed text-body">
              Paystack will collect your card details in a secure popup. STOXA will confirm the verification charge before activating your trial.
            </p>}
            {method && hosted && <p className="text-sm leading-relaxed text-body">
              Paystack will open a secure checkout for this method. Return to STOXA to check verification status.
            </p>}
            {method && <label className="flex items-start gap-3 rounded-control border border-accent/30 p-4 text-sm">
              <Checkbox className="mt-1" checked={accepted} disabled={locked}
                onChange={event => setConsent(event.target.checked ? consentKey : null)} />
              <span>I agree to the {formatKes(quote.trial.verification.amountMinor)} verification charge and the trial terms.{' '}
                {method === paymentMethods.card
                  ? 'An eligible saved card may be charged at renewal only if it provides a reusable authorisation and automatic collection is enabled. Otherwise, I will need to pay manually.'
                  : 'I will need to make a new payment manually when the trial ends.'}{' '}
                The selected subscription is {formatKes(quote.trial.recurringAmountMinor)} per {billingCycle === 'ANNUAL' ? 'year' : 'month'} after the trial.</span>
            </label>}
            {checkout.loadingQuote && <p className="flex items-center gap-2 text-sm" role="status">
              <Spinner label={null} /> Checking verification options…
            </p>}
            {unavailable && <Alert>Payment verification for the free trial is currently unavailable. Review the reasons above or check again.</Alert>}
            {quote && selectedMethod && !method && !unavailable && <p role="status" className="text-sm">
              That payment method is unavailable for this verification. Choose another method.
            </p>}
            <PaymentErrorMessage>{checkout.quoteError || checkout.error}</PaymentErrorMessage>
          </div>
          <div className="grid min-w-0 gap-3 lg:sticky lg:top-5">
            <TrialPaymentSummary plan={plan} billingCycle={billingCycle} offer={offer} quote={quote}
              configurationQuote={configurationQuote} taxMode={catalogue?.tax?.mode} verificationAvailable={available} method={method} />
            {signInRequired ? <Button to={publicPaths.signIn}>Sign in</Button> :
              needsReview ? <Button to={registrationPaths.planReview}>Review subscription</Button> :
                checkout.quoteError || shouldRefresh || unavailable ? (
                  <Button variant="secondary" onClick={checkout.refreshQuote}>Check verification options</Button>
                ) : (
                  <Button type="submit" disabled={!available || !method || !accepted || !csrfToken || checkout.submitting}>
                    {checkout.submitting ? 'Starting verification…' : checkout.unconfirmed ? 'Check verification request' :
                      submitLabels[method] ?? 'Choose a payment method'}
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
