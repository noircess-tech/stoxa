import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import FormActions from '../../../components/forms/FormActions.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { paymentStatusPath, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import SubscriptionSummary from '../../subscriptions/components/SubscriptionSummary.jsx'
import { getSubscriptionPrice } from '../../subscriptions/utils/pricingFormatter.js'
import MpesaPaymentForm, { normalizeMpesaPhone } from '../components/MpesaPaymentForm.jsx'
import PaymentMethodSelector from '../components/PaymentMethodSelector.jsx'
import { savedPaymentId, useCheckout } from '../hooks/useCheckout.js'
import { paymentMethods } from '../services/paymentApi.js'

export function CheckoutSummaryPage({ preferredPlan }) {
  const { selectedPlan, billingCycle } = useSubscription()

  return (
    <>
      <h1 tabIndex={-1}>Payment</h1>
      <p className="page-intro">Review your selection below. Payment setup is pending.</p>
      <div className="mt-6">
        <SubscriptionSummary plan={selectedPlan} cycle={billingCycle} />
      </div>
      <FormActions>
        <Button variant="secondary" to={withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>Back to billing</Button>
      </FormActions>
    </>
  )
}

export default function CheckoutPage({ preferredPlan }) {
  const { state: { organisation } } = useRegistration()
  const { state: { account, csrfToken } } = useAuth()
  const { selectedPlan, billingCycle, retryPlans } = useSubscription()
  const { organisationId } = organisation
  const checkout = useCheckout(organisationId, csrfToken)
  const navigate = useNavigate()
  const [previousPaymentId] = useState(() => savedPaymentId(organisationId))
  const [method, setMethod] = useState(paymentMethods.mpesa)
  const [phone, setPhone] = useState(account?.phoneNumber ?? '')
  const [phoneError, setPhoneError] = useState('')
  const locked = checkout.submitting || checkout.unconfirmed

  if (previousPaymentId) {
    return <Navigate to={paymentStatusPath(organisationId, previousPaymentId)} replace />
  }

  async function submit(event) {
    event.preventDefault()
    const phoneNumber = method === paymentMethods.mpesa ? normalizeMpesaPhone(phone) : undefined
    if (phoneNumber === null) {
      setPhoneError('Enter a valid Kenyan mobile number.')
      event.currentTarget.elements.namedItem('mpesaPhone')?.focus()
      return
    }

    const { totalMinor } = getSubscriptionPrice(selectedPlan.monthlyPriceMinor, billingCycle, selectedPlan.annualDiscountBps)
    const paymentId = await checkout.pay({
      planCode: selectedPlan.code,
      billingCycle,
      method,
      phoneNumber,
      expectedAmountMinor: totalMinor,
    })
    if (paymentId) navigate(paymentStatusPath(organisationId, paymentId), { replace: true })
  }

  return (
    <>
      <h1 tabIndex={-1}>Payment</h1>
      <p className="page-intro">Choose how to pay for your <strong>{selectedPlan.name}</strong> subscription.</p>
      <form className="registration-form" onSubmit={submit} noValidate aria-busy={checkout.submitting}>
        <div className="grid items-start gap-5 lg:grid-cols-2">
          <div className="grid min-w-0 gap-4">
            <PaymentMethodSelector value={method} disabled={locked}
              onChange={value => { setMethod(value); setPhoneError('') }} />
            {method === paymentMethods.mpesa ? (
              <MpesaPaymentForm value={phone} disabled={locked} error={phoneError}
                onChange={value => { setPhone(value); setPhoneError('') }} />
            ) : (
              <p className="text-sm text-body">
                {isOnboardingPreview ? 'Use the sample card payment to see the confirmation flow.' : 'Enter your card details on the payment provider’s checkout page.'}
              </p>
            )}
          </div>
          <SubscriptionSummary plan={selectedPlan} cycle={billingCycle} />
        </div>
        <ErrorMessage className="mt-4">{checkout.error}</ErrorMessage>
        <StepNavigation backTo={locked ? undefined : withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>
          {checkout.code === 'PRICE_CHANGED' ? (
            <Button onClick={() => {
              retryPlans()
              navigate(withPreferredPlan(registrationPaths.plan, preferredPlan?.code))
            }}>Review updated plans</Button>
          ) : (
            <Button type="submit" disabled={checkout.submitting || !csrfToken}>
              {checkout.submitting && <Spinner label={null} />}
              {checkout.submitting ? 'Starting payment…' : checkout.unconfirmed ? 'Check payment request' :
                isOnboardingPreview ? 'Simulate payment' : 'Continue to pay'}
            </Button>
          )}
        </StepNavigation>
      </form>
    </>
  )
}
