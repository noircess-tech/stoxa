import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import {
  beginDemoMfaEnrollment,
  disableDemoMfa,
  getDemoMfaStatus,
  regenerateDemoRecoveryCodes,
  verifyDemoMfaEnrollment,
} from '../../interactive-demo/services/demoSecurityService.js'

const unavailable = () => Promise.reject(Object.assign(new Error('Multi-factor authentication is not available yet.'), { unavailable: true }))

export async function getMfaStatus(...args) {
  if (isDemoModeActive()) return getDemoMfaStatus(...args)
  return unavailable()
}
export async function beginMfaEnrollment(...args) {
  if (isDemoModeActive()) return beginDemoMfaEnrollment(...args)
  return unavailable()
}
export async function verifyMfaEnrollment(code, ...args) {
  if (isDemoModeActive()) return verifyDemoMfaEnrollment(code, ...args)
  return unavailable()
}
export async function disableMfa(...args) {
  if (isDemoModeActive()) return disableDemoMfa(...args)
  return unavailable()
}
export async function regenerateRecoveryCodes(...args) {
  if (isDemoModeActive()) return regenerateDemoRecoveryCodes(...args)
  return unavailable()
}
