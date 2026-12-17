import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { hasSubscriptionAccess } from '../../subscriptions/services/subscriptionLifecycle.js'
import { applicationRegistry } from '../applications/application.registry.js'
import { applicationAccess } from '../utils/applicationAccess.js'
import { useWorkspace } from './useWorkspace.js'

export function useApplicationAccess() {
  const { workspace: { subscription, access: scope, entitlements, accessMode, organisation }, demo } = useWorkspace()
  const moduleCodes = new Set(entitlements?.moduleCodes ?? subscription?.moduleCodes ?? [])
  const subscriptionActive = hasSubscriptionAccess(subscription)
  const isAdminPreview = accessMode === 'ADMIN_PREVIEW' || organisation?.subscriptionExempt === true
  const allowedIds = new Set(Array.isArray(scope?.applicationIds) ? scope.applicationIds : [])
  return applicationRegistry
    .filter(app => !(isAdminPreview && app.id === 'subscription'))
    .map(app => {
      const personal = app.id === 'account' || app.id === 'settings'
      const isSystem = app.type === 'system'
      const allowed = !scope || personal || isSystem || allowedIds.has(app.id)
      const access = allowed ? applicationAccess(app, moduleCodes, subscriptionActive, { adminPreview: isAdminPreview }) : 'restricted'
      return { ...app, access, canOpen: access === 'available' || access === 'included' }
    })
    .filter(app => app.canOpen || isOnboardingPreview && !demo)
}
