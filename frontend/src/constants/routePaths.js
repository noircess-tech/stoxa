import { registrationSteps } from '../../../shared/onboarding/registration.mjs'

export const publicPaths = {
  home: '/',
  features: '/features',
  pricing: '/pricing',
  about: '/about',
  contact: '/contact',
  signIn: '/auth/login',
  unauthorized: '/unauthorized',
}

export const passwordResetPaths = {
  request: '/auth/forgot-password',
  verify: '/auth/verify-reset',
  reset: '/auth/reset-password',
  success: '/auth/password-reset-success',
}

export const accountPaths = {
  sessions: '/account/sessions',
  subscription: '/account/subscription',
}

export const registrationPaths = {
  account: '/create-account',
  verify: '/verify-email',
  organisation: '/register-organisation',
  organisationReview: '/onboarding/organisation/review',
  organisationSuccess: '/onboarding/organisation/success',
  plan: '/choose-plan',
  billing: '/onboarding/subscription/billing',
  configuration: '/onboarding/subscription/configuration',
  planReview: '/onboarding/subscription/review',
  checkout: '/onboarding/checkout',
}

export const webRegistrationSteps = [
  ...registrationSteps,
  { id: 'billing', label: 'Billing cycle' },
  { id: 'checkout', label: 'Payment' },
  { id: 'paymentStatus', label: 'Payment status' },
  { id: 'activation', label: 'Activation' },
]

export const expandedRegistrationSteps = [
  ...webRegistrationSteps.slice(0, 5),
  { id: 'configuration', label: 'Subscription configuration' },
  { id: 'planReview', label: 'Subscription review' },
  ...webRegistrationSteps.slice(5),
]

export function registrationStepFor(page, expanded = false) {
  if (page === 'planReview' && !expanded) return 'checkout'
  return page === 'organisationReview' || page === 'organisationSuccess' ? 'organisation' : page
}

export const paymentStatusRoute = '/onboarding/payment/:organisationId/:paymentId'

export function paymentStatusPath(organisationId, paymentId) {
  return '/onboarding/payment/' + encodeURIComponent(organisationId) + '/' + encodeURIComponent(paymentId)
}

export const activationStatusRoute = '/onboarding/status/:organisationId/:paymentId'

export function activationStatusPath(organisationId, paymentId) {
  return '/onboarding/status/' + encodeURIComponent(organisationId) + '/' + encodeURIComponent(paymentId)
}

export const complimentaryActivationRoute = '/onboarding/complimentary/:organisationId'
export function complimentaryActivationPath(organisationId) {
  return '/onboarding/complimentary/' + encodeURIComponent(organisationId)
}

export const organisationDashboardRoute = '/organisations/:organisationId/dashboard'
export const organisationWorkspaceRoute = organisationDashboardRoute + '/*'

export function organisationDashboardPath(organisationId) {
  return '/organisations/' + encodeURIComponent(organisationId) + '/dashboard'
}

export const legalPaths = {
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  dpa: '/legal/data-processing-agreement',
}

export function withPreferredPlan(pathname, planCode) {
  return planCode ? pathname + '?' + new URLSearchParams({ plan: planCode }).toString() : pathname
}
