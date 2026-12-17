const API_BASE = (process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:4000').replace(/\/+$/, '')

export const apiEndpoints = {
  auth: {
    login: `${API_BASE}/api/auth/organisation/login`,
    session: `${API_BASE}/api/auth/organisation/session`,
    signup: `${API_BASE}/api/auth/organisation/signup`,
    verifyEmail: `${API_BASE}/api/auth/organisation/email-verification/verify`,
    resendEmail: `${API_BASE}/api/auth/organisation/email-verification/resend`,
    changePassword: `${API_BASE}/api/auth/organisation/change-password`,
    forgotPassword: `${API_BASE}/api/auth/organisation/password-reset/request`,
    resendReset: `${API_BASE}/api/auth/organisation/password-reset/resend`,
    verifyReset: `${API_BASE}/api/auth/organisation/password-reset/verify`,
    completeReset: `${API_BASE}/api/auth/organisation/password-reset/complete`,
    logout: `${API_BASE}/api/auth/organisation/logout`,
  },
  organisations: {
    workspace: (organisationId) => `${API_BASE}/api/organisations/${encodeURIComponent(organisationId)}/workspace`,
    memberships: `${API_BASE}/api/auth/organisation/memberships`,
    profile: `${API_BASE}/api/auth/organisation/profile`,
  },
  subscription: {
    base: `${API_BASE}/api/subscription`,
  },
  health: `${API_BASE}/api/health`,
}
