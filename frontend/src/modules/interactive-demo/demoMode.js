import { publicPaths } from '../../constants/routePaths.js'
import { isOnboardingPreview, previewRouterBase } from '../onboarding-preview/previewConfig.js'

export const DEMO_DB_STORAGE_KEY = 'stoxa:demo:db:v1'
export const DEMO_SESSION_STORAGE_KEY = 'stoxa:demo:session:v1'

const routerBase = isOnboardingPreview
  ? previewRouterBase
  : (import.meta.env.BASE_URL || '/').replace(/\/$/, '')

const demoRoot = (routerBase + publicPaths.demo).toLowerCase()

/**
 * Environment-level switch: set VITE_DEMO_MODE=true to launch the entire
 * frontend application directly against the frontend-only Demo data layer.
 */
export function isDemoEnvEnabled() {
  return import.meta.env.VITE_DEMO_MODE === 'true'
}

export function isDemoPath(pathname = typeof window !== 'undefined' ? window.location.pathname : '') {
  const normalized = String(pathname || '').toLowerCase()
  return normalized === demoRoot || normalized.startsWith(`${demoRoot}/`)
}

export function isDemoModeActive() {
  return isDemoEnvEnabled() || isDemoPath()
}
