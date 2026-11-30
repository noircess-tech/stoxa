import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { hasSubscriptionAccess } from '../../subscriptions/services/subscriptionLifecycle.js'
import { applicationRegistry } from '../applications/application.registry.js'
import { applicationAccess } from '../utils/applicationAccess.js'
import { useWorkspace } from './useWorkspace.js'

export function useApplicationAccess() {
  const { workspace: { subscription } } = useWorkspace()
  const moduleCodes = new Set(subscription.moduleCodes)
  const subscriptionActive = hasSubscriptionAccess(subscription)
  return applicationRegistry
    .map(app => {
      const access = applicationAccess(app, moduleCodes, subscriptionActive)
      return { ...app, access, canOpen: access === 'available' || access === 'included' }
    })
    .filter(app => isOnboardingPreview || app.canOpen)
}
