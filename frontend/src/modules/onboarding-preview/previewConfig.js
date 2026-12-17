import { organisationDashboardPath } from '../../constants/routePaths.js'

const base = import.meta.env.BASE_URL

export const previewHubPath = import.meta.env.DEV ? base + 'preview' : ''
export const sitePreviewBase = import.meta.env.DEV ? previewHubPath + '/site' : ''
export const onboardingPreviewBase = import.meta.env.DEV ? previewHubPath + '/onboarding' : ''

function atOrBelow(path) {
  return window.location.pathname === path || window.location.pathname.startsWith(path + '/')
}

export const isPreviewHub = import.meta.env.DEV && (
  window.location.pathname === previewHubPath || window.location.pathname === previewHubPath + '/'
)
export const isSitePreview = import.meta.env.DEV && atOrBelow(sitePreviewBase)
export const isOnboardingPreview = import.meta.env.DEV && (isSitePreview || atOrBelow(onboardingPreviewBase))
export const previewRouterBase = isSitePreview ? sitePreviewBase : onboardingPreviewBase

export const sampleWorkspaceId = 'preview-workspace'
export const workspacePreviewUrl = import.meta.env.DEV ? onboardingPreviewBase + organisationDashboardPath(sampleWorkspaceId) : ''
export const isDirectWorkspacePreview = import.meta.env.DEV && atOrBelow(
  previewRouterBase + organisationDashboardPath(sampleWorkspaceId),
)

export const previewCode = '482931'

export const sampleAccount = {
  firstName: 'Amani',
  lastName: 'Mwangi',
  email: 'amani@example.com',
  username: 'amani.mwangi',
  phoneNumber: '+254710000000',
  password: 'StoxaPreview1!',
  confirmPassword: 'StoxaPreview1!',
}

export const sampleOrganisation = {
  name: 'Example Retail',
  type: 'Limited company',
  industry: 'Retail',
  countryCode: 'KE',
  businessEmail: 'retail@example.com',
  businessPhone: '+254710000000',
  businessAddress: 'Nairobi, Kenya',
}
