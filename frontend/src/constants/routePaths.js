export const publicPaths = {
  home: '/',
  features: '/features',
  pricing: '/pricing',
  about: '/about',
  contact: '/contact',
  signIn: '/auth/login',
}

export const registrationPaths = {
  account: '/create-account',
  verify: '/verify-email',
  organisation: '/register-organisation',
  plan: '/choose-plan',
}

export const legalPaths = {
  terms: '/legal/terms',
  privacy: '/legal/privacy',
  dpa: '/legal/data-processing-agreement',
}

export function withPreferredPlan(pathname, planCode) {
  return planCode ? pathname + '?' + new URLSearchParams({ plan: planCode }).toString() : pathname
}
