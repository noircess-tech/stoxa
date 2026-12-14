const unavailable = () => Promise.reject(Object.assign(new Error('Multi-factor authentication is not available yet.'), { unavailable: true }))
export const getMfaStatus = unavailable
export const beginMfaEnrollment = unavailable
export const verifyMfaEnrollment = unavailable
export const disableMfa = unavailable
export const regenerateRecoveryCodes = unavailable
