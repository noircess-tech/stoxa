const base = import.meta.env.BASE_URL

export const previewBase = base + 'preview/onboarding'
export const liveAccountUrl = base + 'create-account'
export const isOnboardingPreview = import.meta.env.DEV && (
  window.location.pathname === previewBase || window.location.pathname.startsWith(previewBase + '/')
)

export const previewCode = '482931'

export const sampleAccount = {
  firstName: 'Amani',
  lastName: 'Mwangi',
  email: 'amani@example.com',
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
