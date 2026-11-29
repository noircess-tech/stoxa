import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import { usePaymentStatus } from '../../payments/hooks/usePaymentStatus.js'
import { paymentVerified } from '../../payments/services/paymentApi.js'
import { useSubscriptionDetails } from '../../subscriptions/hooks/useSubscriptionDetails.js'

const workspaceSteps = new Set(['ORGANISATION_PROFILE', 'BUSINESS_LOCATIONS', 'MODULE_CONFIGURATION', 'TEAM_INVITATIONS', 'REVIEW_SETUP'])

export function useActivationStatus(organisationId, paymentId) {
  const paymentStatus = usePaymentStatus(organisationId, paymentId)
  const confirmed = !paymentStatus.error && paymentVerified(paymentStatus.payment)
  const trial = paymentStatus.payment?.trial
  const onboarding = useOnboardingProgress(confirmed ? organisationId : undefined, { pollUntilComplete: true })
  const step = onboarding.progress?.nextStep
  const organisationStatus = trial?.organisationStatus ?? paymentStatus.payment?.organisationStatus
  const ready = step === 'COMPLETE' && (organisationStatus == null || organisationStatus === 'ACTIVE') &&
    (!trial || trial.activationStatus === 'ACTIVE')
  const preparing = workspaceSteps.has(step) || trial?.activationStatus === 'PENDING' || trial?.organisationStatus === 'PENDING'
  const { workspace } = useSubscriptionDetails(ready ? organisationId : undefined)

  return { paymentStatus, confirmed, ready, preparing, completed: ready ? 3 : preparing ? 2 : 1,
    checking: onboarding.checking || paymentStatus.checking, unavailable: onboarding.unavailable, checkAgain: () => {
      onboarding.checkAgain()
      if (trial || organisationStatus) paymentStatus.checkAgain()
    },
    subscription: workspace?.subscription }
}
