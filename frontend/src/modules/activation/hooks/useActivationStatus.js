import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import { usePaymentStatus } from '../../payments/hooks/usePaymentStatus.js'
import { paymentStatuses } from '../../payments/services/paymentApi.js'
import { useSubscriptionDetails } from '../../subscriptions/hooks/useSubscriptionDetails.js'

const workspaceSteps = new Set(['ORGANISATION_PROFILE', 'BUSINESS_LOCATIONS', 'MODULE_CONFIGURATION', 'TEAM_INVITATIONS', 'REVIEW_SETUP'])

export function useActivationStatus(organisationId, paymentId) {
  const paymentStatus = usePaymentStatus(organisationId, paymentId)
  const confirmed = paymentStatus.payment?.status === paymentStatuses.confirmed
  const onboarding = useOnboardingProgress(confirmed ? organisationId : undefined, { pollUntilComplete: true })
  const step = onboarding.progress?.nextStep
  const ready = step === 'COMPLETE'
  const preparing = workspaceSteps.has(step)
  const { workspace } = useSubscriptionDetails(ready ? organisationId : undefined)

  return { paymentStatus, confirmed, ready, preparing, completed: ready ? 3 : preparing ? 2 : 1,
    checking: onboarding.checking, unavailable: onboarding.unavailable, checkAgain: onboarding.checkAgain,
    subscription: workspace?.subscription }
}
