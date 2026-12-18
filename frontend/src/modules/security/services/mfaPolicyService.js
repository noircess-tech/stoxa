import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import { getDemoMfaPolicy, updateDemoMfaPolicy } from '../../interactive-demo/services/demoSecurityService.js'

export async function getMfaPolicy() {
  if (isDemoModeActive()) return getDemoMfaPolicy()
  return { available: false }
}

export async function updateMfaPolicy(payload) {
  if (isDemoModeActive()) return updateDemoMfaPolicy(payload)
  throw Object.assign(new Error('MFA policy updates require backend security service support.'), { unavailable: true })
}
