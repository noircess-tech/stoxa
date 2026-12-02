import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { hasSubscriptionAccess } from '../../subscriptions/services/subscriptionLifecycle.js'
import { applicationRegistry } from '../applications/application.registry.js'
import { applicationAccess } from '../utils/applicationAccess.js'
import { useWorkspace } from './useWorkspace.js'

export function useApplicationAccess() {
  const { workspace: { subscription, access: scope }, demo } = useWorkspace()
  const moduleCodes = new Set(subscription.moduleCodes)
  const subscriptionActive = hasSubscriptionAccess(subscription)
  const allowedIds = new Set(Array.isArray(scope?.applicationIds) ? scope.applicationIds : [])
  return applicationRegistry
    .map(app => {
      const personal = app.id === 'account' || app.id === 'settings'
      const allowed = !scope || personal || allowedIds.has(app.id)
      const access = allowed ? applicationAccess(app, moduleCodes, subscriptionActive) : 'restricted'
      return { ...app, access, canOpen: access === 'available' || access === 'included' }
    })
    .filter(app => app.canOpen || isOnboardingPreview && !demo)
}
