import { AnimatePresence, domAnimation, LazyMotion, m, useReducedMotion } from 'framer-motion'
import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { paymentStatusPath, publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import MpesaPaymentForm, { normalizeMpesaPhone } from '../components/MpesaPaymentForm.jsx'
import MpesaTillPaymentForm, { normalizeTillNumber } from '../components/MpesaTillPaymentForm.jsx'
import PaymentErrorMessage from '../components/PaymentErrorMessage.jsx'
import PaymentMethodSelector from '../components/PaymentMethodSelector.jsx'
import PaymentSummary from '../components/PaymentSummary.jsx'
import { savedPaymentId, useCheckout } from '../hooks/useCheckout.js'
import { paymentMethods } from '../services/paymentApi.js'

const submitLabels = {
  [paymentMethods.mpesa]: 'Pay with M-PESA',
  [paymentMethods.till]: 'Pay from Till',
  [paymentMethods.pesalink]: 'Get transfer details',
  [paymentMethods.card]: 'Continue to card payment',
}

export default function CheckoutPage({ preferredPlan }) {
  const { state: { organisation } } = useRegistration()
  const { state: { account, csrfToken } } = useAuth()
  const { selectedPlan, billingCycle } = useSubscription()
  const { organisationId } = organisation
  const checkout = useCheckout(organisationId, selectedPlan.code, billingCycle, csrfToken)
  const navigate = useNavigate()
  const reduceMotion = useReducedMotion()
  const [previousPaymentId] = useState(() => savedPaymentId(organisationId))
  const [selectedMethod, setSelectedMethod] = useState(null)
  const [phone, setPhone] = useState(account?.phoneNumber ?? '')
  const [till, setTill] = useState('')
  const [fieldError, setFieldError] = useState('')
  const { quote, loadingQuote, quoteError } = checkout
  const method = quote?.methods.some(option => option.method === selectedMethod && option.available) ? selectedMethod : null
  const unavailable = quote && !quote.methods.some(option => option.available)
  const locked = checkout.submitting || checkout.unconfirmed
  const shouldRefresh = checkout.code === 'PRICE_CHANGED' || checkout.code === 'PAYMENT_METHOD_UNAVAILABLE'
  const signInRequired = checkout.signInRequired || checkout.code === 'SIGN_IN_REQUIRED'

  if (previousPaymentId) {
    return <Navigate to={paymentStatusPath(organisationId, previousPaymentId)} replace />
  }

  async function submit(event) {
    event.preventDefault()
    if (!method || !quote || !csrfToken || checkout.submitting || shouldRefresh || signInRequired) return
    const details = {
      planCode: quote.planCode,
      billingCycle: quote.billingCycle,
      method,
      expectedAmountMinor: quote.amountMinor,
    }

    if (method === paymentMethods.mpesa) {
      details.phoneNumber = normalizeMpesaPhone(phone)
      if (!details.phoneNumber) {
        setFieldError('Enter a valid Kenyan mobile number.')
        event.currentTarget.elements.namedItem('mpesaPhone')?.focus()
        return
      }
    }
    if (method === paymentMethods.till) {
      details.tillNumber = normalizeTillNumber(till)
      if (!details.tillNumber) {
        setFieldError('Enter the business Till number using digits only.')
        event.currentTarget.elements.namedItem('tillNumber')?.focus()
        return
      }
    }

    const payment = await checkout.pay(details)
    if (!payment) return
    navigate(paymentStatusPath(organisationId, payment.paymentId), { replace: true })
  }

  return (
    <>
      <h1 tabIndex={-1}>Payment</h1>
      <p className="page-intro">Choose your payment method and review the total before paying.</p>
      <form className="registration-form" onSubmit={submit} noValidate aria-busy={loadingQuote || checkout.submitting}>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 gap-4">
            <PaymentMethodSelector value={method} methods={quote?.methods} disabled={locked || !quote || shouldRefresh}
              onChange={value => { setSelectedMethod(value); setFieldError('') }} />
            <LazyMotion features={domAnimation}>
              <AnimatePresence initial={false} mode="wait">
                {method && (
                  <m.div key={method} initial={reduceMotion ? false : { opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}
                    exit={reduceMotion ? undefined : { opacity: 0 }} transition={{ duration: reduceMotion ? 0 : 0.15 }}>
                    {method === paymentMethods.mpesa && (
                      <MpesaPaymentForm value={phone} disabled={locked} error={fieldError}
                        onChange={value => { setPhone(value); setFieldError('') }} />
                    )}
                    {method === paymentMethods.till && (
                      <MpesaTillPaymentForm value={till} disabled={locked} error={fieldError}
                        onChange={value => { setTill(value); setFieldError('') }} />
                    )}
                    {method === paymentMethods.pesalink && (
                      <p className="text-sm leading-relaxed text-body">
                        Get a temporary bank account number and narration. You’ll use both to make a PesaLink transfer in your banking app.
                      </p>
                    )}
                    {method === paymentMethods.card && (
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
            {unavailable && <p className="text-sm text-body">No payment methods are available for this amount.</p>}
          </div>
          <div className="grid gap-2">
            <PaymentSummary plan={selectedPlan} billingCycle={billingCycle} quote={quote} />
            {!locked && <Button variant="text" className="justify-self-start"
              to={withPreferredPlan(registrationPaths.planReview, preferredPlan?.code)}>Review plan and billing</Button>}
          </div>
        </div>
        <PaymentErrorMessage className="mt-4">{quoteError || checkout.error}</PaymentErrorMessage>
        <StepNavigation backTo={locked ? undefined : withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>
          {signInRequired ? (
            <Button to={publicPaths.signIn}>Sign in</Button>
          ) : quoteError || shouldRefresh || unavailable ? (
            <Button variant="secondary" onClick={checkout.refreshQuote}>Check payment options</Button>
          ) : (
            <Button type="submit" disabled={checkout.submitting || !method || !quote || !csrfToken}>
              {checkout.submitting && <Spinner label={null} />}
              {checkout.submitting ? 'Starting payment…' : checkout.unconfirmed ? 'Check payment request' :
                isOnboardingPreview && method ? 'Simulate payment' : submitLabels[method] ?? 'Choose a payment method'}
            </Button>
          )}
        </StepNavigation>
      </form>
    </>
  )
}
