import { registrationSteps } from '../../../shared/onboarding/registration.mjs'

export const publicPaths = {
  home: '/',
  product: '/product',
  industries: '/industries',
  features: '/features',
  pricing: '/pricing',
  about: '/about',
  contact: '/contact',
  demo: '/demo',
  signIn: '/auth/login',
  unauthorized: '/unauthorized',
}

export const productModulesPath = publicPaths.product + '#modules'
export const contactFaqPath = publicPaths.contact + '#faq'
export const pricingConfigurationAnchor = '#build-subscription'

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

export const adminPaths = {
  home: '/admin',
  login: '/admin/login',
  activate: '/admin/activate',
  setup: '/admin/setup',
  forgotPassword: '/admin/forgot-password',
  verifyRecovery: '/admin/verify-recovery',
  resetPassword: '/admin/reset-password',
  space: '/admin/space',
  account: '/admin/account',
  preferences: '/admin/preferences',
  settings: '/admin/settings',
  administrators: '/admin/account/administrators',
  inviteAdministrator: '/admin/account/administrators/invite',
  organisationAccess: '/admin/organisations/:organisationId/access',
}

export function administratorDetailsPath(adminId) {
  return adminPaths.administrators + '/' + encodeURIComponent(adminId)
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
  { id: 'configuration', label: 'Subscription configuration' },
  { id: 'planReview', label: 'Subscription review' },
  { id: 'checkout', label: 'Payment' },
  { id: 'paymentStatus', label: 'Payment status' },
  { id: 'activation', label: 'Activation' },
]

export function registrationStepFor(page) {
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
export const workspaceDirectRoute = '/workspace'
export const workspaceDirectRoutes = workspaceDirectRoute + '/*'
export const renewalReturnRoute = '/organisation/:organisationId'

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

export function needsSubscriptionCatalogue(pathname) {
  return [publicPaths.home, publicPaths.pricing, publicPaths.industries, publicPaths.contact,
    registrationPaths.account, registrationPaths.verify, registrationPaths.organisation, registrationPaths.plan].includes(pathname) ||
    pathname.startsWith('/onboarding/')
}
