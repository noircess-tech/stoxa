import { useEffect, useState } from 'react'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import { BillingIdentity } from '../../payments/components/CheckoutDetails.jsx'
import PaymentSummary from '../../payments/components/PaymentSummary.jsx'
import TrialPaymentSummary from '../../payments/components/TrialPaymentSummary.jsx'
import { canStartTrialVerification, getPaymentQuote } from '../../payments/services/paymentApi.js'
import IncludedModulesCard, { usePublishedPlanModules } from '../components/IncludedModulesCard.jsx'

export default function SubscriptionReviewPage({ preferredPlan }) {
  const { selectedPlan, billingCycle, trialOffer } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const includedModules = usePublishedPlanModules()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState(null)
  const organisationId = organisation.organisationId
  const planCode = selectedPlan.code
  const offerId = trialOffer?.offerId
  const requestKey = [organisationId, planCode, billingCycle, offerId, attempt].join(':')
  const current = result?.key === requestKey ? result : null
  const quote = current?.quote

  useEffect(() => {
    const controller = new AbortController()
    getPaymentQuote(organisationId, planCode, billingCycle, controller.signal, offerId).then(quote => {
      if (!controller.signal.aborted) setResult({ key: requestKey, quote })
    }, error => {
      if (!controller.signal.aborted) setResult({ key: requestKey, error })
    })
    return () => controller.abort()
  }, [organisationId, planCode, billingCycle, offerId, requestKey])

  return (
    <>
      <h1 tabIndex={-1}>Review your subscription.</h1>
      <p className="page-intro">Check your organisation and subscription total before payment.</p>
      <div className="mt-6 grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 gap-4">
          <BillingIdentity organisation={organisation} email={organisation.businessEmail} />
          <IncludedModulesCard includedModules={includedModules} />
          <Card as="section" surface="inset" className="text-sm">
            <p><strong className="text-heading">{selectedPlan.includedUsers}</strong> users included with {selectedPlan.name}.</p>
          </Card>
        </div>
        <div className="grid min-w-0 gap-3 xl:sticky xl:top-5">
          {trialOffer ? <TrialPaymentSummary plan={selectedPlan} billingCycle={billingCycle} offer={trialOffer} quote={quote}
            verificationAvailable={canStartTrialVerification(quote)} /> :
            <PaymentSummary plan={selectedPlan} billingCycle={billingCycle} quote={quote} />}
          {!current && <Spinner label="Checking your subscription quote" />}
          {current?.error && <ErrorMessage>{current.error.message || 'We couldn’t confirm your subscription total.'}</ErrorMessage>}
        </div>
      </div>
      <StepNavigation>
        <Button variant="secondary" to={withPreferredPlan(registrationPaths.configuration, preferredPlan?.code)}>Edit subscription</Button>
        {current?.error?.status === 401 || current?.error?.status === 403 ? <Button to={publicPaths.signIn}>Sign in</Button> :
          current?.error ? <Button onClick={() => setAttempt(previous => previous + 1)}>Check price again</Button> :
            quote ? <Button to={withPreferredPlan(registrationPaths.checkout, preferredPlan?.code)}>Continue to Payment</Button> :
              <Button disabled>Continue to Payment</Button>}
      </StepNavigation>
    </>
  )
}
