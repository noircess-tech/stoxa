import { activationStatusPath, complimentaryActivationPath, organisationDashboardPath, paymentStatusPath, registrationPaths } from '../../../constants/routePaths.js'
import { paymentStatuses } from '../../payments/services/paymentApi.js'
import { getSavedSubscription } from '../../subscriptions/services/subscriptionApi.js'
import { arrangements, parseComplimentaryActivation } from '../../subscriptions/services/subscriptionLifecycle.js'
import { getOrganisationOnboarding } from './organisationApi.js'

export async function getOnboardingResume(organisationId, signal) {
  if (organisationId === null) return { path: registrationPaths.organisation }
  if (!organisationId) throw new Error('We couldn’t find your organisation. Try again.')

  const { nextStep, payment, activation } = await getOrganisationOnboarding(organisationId, { signal })
  if (nextStep === 'COMPLETE') return { path: organisationDashboardPath(organisationId) }
  if (parseComplimentaryActivation(activation)) return { path: complimentaryActivationPath(organisationId) }
  if (nextStep === 'CHOOSE_PLAN') return { path: registrationPaths.plan }

  const validAttempt = typeof payment?.paymentId === 'string' && Boolean(payment.paymentId.trim()) &&
    Object.values(paymentStatuses).includes(payment.status)
  if (payment !== null && !validAttempt) throw new Error('We couldn’t confirm your saved payment status. Try again.')
  if (nextStep !== 'COMPLETE_PAYMENT' && payment?.status !== paymentStatuses.confirmed) {
    throw new Error('We couldn’t confirm the next step for your organisation. Try again.')
  }

  const selection = await getSavedSubscription(organisationId, signal)
  if (!selection) throw new Error('We couldn’t find your saved plan and billing cycle. Try again.')
  if (payment?.status === paymentStatuses.confirmed && (payment.arrangement ?? arrangements.paid) === arrangements.paid &&
      selection.arrangement === arrangements.paid) {
    return { path: activationStatusPath(organisationId, payment.paymentId), selection }
  }
  if (payment) return { path: paymentStatusPath(organisationId, payment.paymentId), selection }
  return { path: selection.configurationStage === 'CONFIGURATION' ? registrationPaths.configuration :
    selection.configurationStage === 'REVIEW' ? registrationPaths.planReview : registrationPaths.checkout, selection }
}
