import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { activationStatusPath, complimentaryActivationPath, organisationDashboardPath, paymentStatusPath, publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import ConfigurationTotals from '../../subscriptions/components/ConfigurationTotals.jsx'
import { useSubscriptionConfiguration } from '../../subscriptions/hooks/useSubscriptionConfiguration.js'
import { loadConfiguration, validConfigurationQuote } from '../../subscriptions/services/configurationApi.js'
import { arrangements, parseComplimentaryActivation, validDate } from '../../subscriptions/services/subscriptionLifecycle.js'
import { BillingIdentity, CheckoutHeading, PaystackSecurity } from '../components/CheckoutDetails.jsx'
import MpesaPaymentForm, { normalizeMpesaPhone } from '../components/MpesaPaymentForm.jsx'
import MpesaTillPaymentForm, { normalizeTillNumber } from '../components/MpesaTillPaymentForm.jsx'
import PaymentErrorMessage from '../components/PaymentErrorMessage.jsx'
import PaymentMethodSelector from '../components/PaymentMethodSelector.jsx'
import PaymentSummary from '../components/PaymentSummary.jsx'
import PaymentReference from '../components/PaymentReference.jsx'
import PaymentStatusIndicator from '../components/PaymentStatusIndicator.jsx'
import TrialCheckoutForm from '../components/TrialCheckoutForm.jsx'
import { savedPaymentId, useCheckout } from '../hooks/useCheckout.js'
import { usePaymentStatus } from '../hooks/usePaymentStatus.js'
import { canRetryPayment, latestPaymentId, paymentMethods, paymentVerified } from '../services/paymentApi.js'

const submitLabels = {
  [paymentMethods.mpesa]: 'Pay with M-PESA',
  [paymentMethods.till]: 'Pay with M-PESA Till',
  [paymentMethods.pesalink]: 'Pay with PesaLink',
  [paymentMethods.card]: 'Continue with card',
}

export default function CheckoutPage({ preferredPlan }) {
  const { state: { organisation } } = useRegistration()
  const { state: { csrfToken } } = useAuth()
  const { selectedPlan, billingCycle, trialOffer, configurationStage } = useSubscription()
  const { active, activeCatalogue, sample, confirmedConfiguration } = useSubscriptionConfiguration()
  const organisationId = organisation?.organisationId
  const { progress, checking, unavailable, checkAgain } = useOnboardingProgress(organisationId)
  const latest = latestPaymentId(progress)
  const previousId = latest === null ? savedPaymentId(organisationId) : latest
  const status = usePaymentStatus(organisationId, previousId)
  const [retryOf, setRetryOf] = useState(null)
  const safeRetry = Boolean(previousId && retryOf === previousId && !status.error && canRetryPayment(status.payment))

  if (progress?.nextStep === 'COMPLETE') return <Navigate to={organisationDashboardPath(organisationId)} replace />
  if (parseComplimentaryActivation(progress?.activation)) return <Navigate to={complimentaryActivationPath(organisationId)} replace />
  const verified = paymentVerified(status.payment) && !status.error

  if (checking || unavailable || latest === undefined || progress?.nextStep !== 'COMPLETE_PAYMENT') {
    return (
      <>
        <h1 tabIndex={-1}>Payment</h1>
        {checking ? <Spinner className="mt-4" label="Checking your saved checkout" /> :
          <div className="mt-4 grid justify-items-start gap-3">
            <PaymentErrorMessage>We couldn’t confirm your saved checkout. Check again before starting a payment.</PaymentErrorMessage>
            <Button variant="secondary" onClick={checkAgain}>Check again</Button>
          </div>}
      </>
    )
  }

  if (previousId && !safeRetry) {
    return (
      <>
        <h1 tabIndex={-1}>Review your payment</h1>
        <p className="page-intro">Your {selectedPlan.name} {trialOffer ? 'trial selection' : 'selection'} and billing cycle are saved.</p>
        <Card surface="inset" className="mt-5 grid gap-4">
          {status.payment && <>
            <PaymentStatusIndicator status={status.payment.status} />
            <dl><PaymentReference paymentId={status.payment.paymentId} reference={status.payment.reference} /></dl>
          </>}
          {status.checking && <Spinner label="Checking the existing attempt" />}
          <PaymentErrorMessage>{status.error}</PaymentErrorMessage>
          <div className="flex flex-wrap items-center gap-3">
            {status.signInRequired ? <Button to={publicPaths.signIn}>Sign in</Button> : (
              <>
                {verified && <Button to={activationStatusPath(organisationId, previousId)}>Continue to activation</Button>}
                <Button variant={verified ? 'secondary' : 'primary'} to={paymentStatusPath(organisationId, previousId)}>View payment status</Button>
                <Button variant="secondary" onClick={status.checkAgain} disabled={status.checking}>Check again</Button>
                {!status.checking && !status.error && canRetryPayment(status.payment) && (
                  <Button variant="secondary" onClick={() => setRetryOf(previousId)}>Try another payment</Button>
                )}
              </>
            )}
          </div>
        </Card>
      </>
    )
  }

  const retry = safeRetry ? retryOf : undefined
  const details = { organisationId, selectedPlan, billingCycle, trialOffer, csrfToken, preferredPlan, retry }
  return active || configurationStage ? <ConfiguredCheckout key={organisationId + ':' + selectedPlan.code + ':' + billingCycle}
    details={details} catalogue={activeCatalogue} savedConfiguration={confirmedConfiguration} sample={sample} /> :
    <CheckoutForm details={details} />
}

function ConfiguredCheckout({ details, catalogue, savedConfiguration, sample }) {
  const { organisationId, selectedPlan, billingCycle, trialOffer } = details
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (sample || savedConfiguration) return
    const controller = new AbortController()
    loadConfiguration(organisationId, controller.signal).then(
      value => { if (!controller.signal.aborted) setResult({ value }) },
      error => { if (!controller.signal.aborted) setResult({ error: error.message }) },
    )
    return () => controller.abort()
  }, [organisationId, sample, savedConfiguration])

  const configuration = savedConfiguration ?? result?.value
  const quote = configuration?.quote
  const valid = !sample && catalogue && configuration?.stage === 'PAYMENT' && validDate(configuration.acceptedAt) &&
    configuration.draft?.planCode === selectedPlan.code && configuration.draft.billingCycle === billingCycle &&
    validConfigurationQuote(quote, configuration.draft) &&
    quote.arrangement === (trialOffer ? arrangements.trial : arrangements.paid)
  if (valid) return <CheckoutForm details={details} configurationQuote={quote} catalogue={catalogue} />

  return (
    <>
      <h1 tabIndex={-1}>Review your subscription before paying</h1>
      {sample ? <p className="page-intro">Payment requires a backend-confirmed quote.</p> :
        !savedConfiguration && !result ? <Spinner className="mt-4" label="Checking your confirmed subscription" /> :
          <PaymentErrorMessage className="mt-4">{result?.error || 'Your subscription needs a current, confirmed quote.'}</PaymentErrorMessage>}
      <StepNavigation><Button to={registrationPaths.planReview}>Review subscription</Button></StepNavigation>
    </>
  )
}

function CheckoutForm({ details, configurationQuote, catalogue }) {
  const { organisationId, selectedPlan, billingCycle, trialOffer, csrfToken, preferredPlan, retry } = details
  return trialOffer ? <TrialCheckoutForm organisationId={organisationId} plan={selectedPlan} offer={trialOffer}
    billingCycle={billingCycle} csrfToken={csrfToken} retryOf={retry} configurationQuote={configurationQuote} catalogue={catalogue} /> :
    <PaidCheckoutForm organisationId={organisationId} selectedPlan={selectedPlan} billingCycle={billingCycle}
      csrfToken={csrfToken} preferredPlan={preferredPlan} retryOf={retry} configurationQuote={configurationQuote} catalogue={catalogue} />
}

function PaidCheckoutForm({ organisationId, selectedPlan, billingCycle, csrfToken, preferredPlan, retryOf, configurationQuote, catalogue }) {
  const { state: { account } } = useAuth()
  const { state: { organisation } } = useRegistration()
  const checkout = useCheckout(organisationId, selectedPlan.code, billingCycle, csrfToken, { retryOf, configurationQuote })
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const methodKey = 'stoxa:payment-method:' + organisationId
  const [selectedMethod, setSelectedMethod] = useState(() => {
    try { return sessionStorage.getItem(methodKey) } catch { return null }
  })
  const [phone, setPhone] = useState(account?.phoneNumber ?? '')
  const [till, setTill] = useState('')
  const [fieldError, setFieldError] = useState('')
  const { quote, loadingQuote, quoteError } = checkout
  const method = quote?.methods.some(option => option.method === selectedMethod && option.available) ? selectedMethod : null
  const hosted = quote?.methods.find(option => option.method === method)?.checkoutExperience === 'HOSTED'
  const unavailable = quote && !quote.methods.some(option => option.available)
  const locked = checkout.submitting || checkout.unconfirmed
  const needsReview = ['QUOTE_EXPIRED', 'QUOTE_CONFIRMATION_REQUIRED'].includes(checkout.code)
  const shouldRefresh = checkout.code === 'PRICE_CHANGED' || checkout.code === 'PAYMENT_METHOD_UNAVAILABLE'
  const signInRequired = checkout.signInRequired || checkout.code === 'SIGN_IN_REQUIRED'

  async function submit(event) {
    event.preventDefault()
    if (!method || !quote || !csrfToken || checkout.submitting || needsReview || shouldRefresh || signInRequired) return
    const details = {
      planCode: quote.planCode,
      billingCycle: quote.billingCycle,
      method,
      expectedAmountMinor: quote.amountMinor,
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
    if (hosted && payment.method === method && payment.checkoutUrl) {
      window.location.assign(payment.checkoutUrl)
      return
    }
    navigate(paymentStatusPath(organisationId, payment.paymentId))
  }

  function chooseMethod(value) {
    setSelectedMethod(value)
    setFieldError('')
    try { sessionStorage.setItem(methodKey, value) } catch { /* The selection still works without storage. */ }
  }

  return (
    <>
      <CheckoutHeading />
      <form className="registration-form" onSubmit={submit} noValidate aria-busy={loadingQuote || checkout.submitting}>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 gap-4">
            <BillingIdentity organisation={organisation} email={quote?.billingEmail ?? organisation?.businessEmail ?? account?.email} />
            <PaymentMethodSelector value={method} methods={quote?.methods} disabled={locked || !quote || shouldRefresh}
              onChange={chooseMethod} />
            <LazyMotion features={domAnimation}>
              <AnimatePresence initial={false} mode="wait">
                {method && (
                  <m.div key={method} initial={reduceMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.15 }}>
                    {hosted && <p className="text-sm leading-relaxed text-body">
                      {method === paymentMethods.card ? 'Paystack will securely collect your card details.' :
                        method === paymentMethods.pesalink ? 'Paystack will provide the bank transfer instructions.' :
                          'Select your payment provider on Paystack and follow its authorisation instructions.'}
                    </p>}
                    {!hosted && method === paymentMethods.mpesa && (
                      <MpesaPaymentForm value={phone} disabled={locked} error={fieldError}
                        onChange={value => { setPhone(value); setFieldError('') }} />
                    )}
                    {!hosted && method === paymentMethods.till && (
                      <MpesaTillPaymentForm value={till} disabled={locked} error={fieldError}
                        onChange={value => { setTill(value); setFieldError('') }} />
                    )}
                    {!hosted && method === paymentMethods.pesalink && (
                      <p className="text-sm leading-relaxed text-body">
                        Get a temporary bank account number and narration. You’ll use both to make a PesaLink transfer in your banking app.
                      </p>
                    )}
                    {!hosted && method === paymentMethods.card && (
                      <p className="text-sm leading-relaxed text-body">
                        {isOnboardingPreview ? 'The local checkout simulates card approval.' :
                          'Paystack will collect your card details in a secure popup. STOXA will check your payment here.'}
                      </p>
                    )}
                  </m.div>
                )}
              </AnimatePresence>
            </LazyMotion>
            {loadingQuote && <p className="flex items-center gap-2 text-sm" role="status"><Spinner label={null} /> Checking amount and payment methods…</p>}
            {unavailable && <p className="text-sm text-body">No payment methods are currently available for this checkout. Review the reasons above or check again.</p>}
            {quote && selectedMethod && !method && !unavailable &&
              <p role="status" className="text-sm">Your previous payment method is unavailable for this amount. Choose another method.</p>}
          </div>
          <div className="grid min-w-0 gap-3 lg:sticky lg:top-5">
            {configurationQuote ? <ConfigurationTotals catalogue={catalogue} calculation={configurationQuote.breakdown} quote={configurationQuote} /> :
              <PaymentSummary plan={selectedPlan} billingCycle={billingCycle} quote={quote} />}
            {configurationQuote && !locked && <Button variant="text" className="justify-self-start"
              to={withPreferredPlan(registrationPaths.planReview, preferredPlan?.code)}>Review plan and billing</Button>}
            <PaymentErrorMessage>{quoteError || checkout.error}</PaymentErrorMessage>
          {signInRequired ? (
            <Button to={publicPaths.signIn}>Sign in</Button>
          ) : needsReview ? (
            <Button to={registrationPaths.planReview}>Review subscription</Button>
          ) : quoteError || shouldRefresh || unavailable ? (
            <Button variant="secondary" onClick={checkout.refreshQuote}>Check payment options</Button>
          ) : (
            <Button type="submit" disabled={checkout.submitting || !method || !quote || !csrfToken}>
              {checkout.submitting && <Spinner label={null} />}
              {checkout.submitting ? 'Starting payment…' : checkout.unconfirmed ? 'Check payment request' :
                isOnboardingPreview && method ? 'Simulate payment' : submitLabels[method] ?? 'Choose a payment method'}
            </Button>
          )}
            <PaystackSecurity />
          </div>
        </div>
        <StepNavigation backTo={locked ? undefined : withPreferredPlan(registrationPaths.billing, preferredPlan?.code)} />
      </form>
    </>
  )
}
