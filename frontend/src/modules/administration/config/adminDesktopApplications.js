import { adminModuleCatalog, getAdminModulesForRole } from './adminModuleCatalog.js'
import { adminPath } from './adminNavigation.js'

export const knownAdminApplicationIds = new Set(adminModuleCatalog.map(module => module.id))

export function getAdminDesktopModules(state) {
  if (state.status !== 'authenticated') return []
  return getAdminModulesForRole(state.role, {
    authorisedIds: Array.isArray(state.permissions) ? state.permissions : [],
  })
}

export function getAdminDesktopApplications(state) {
  return getAdminDesktopModules(state)
    .filter(module => module.placement === 'grid' || module.path === 'account')
    .map(module => ({ ...module, component: module.icon, to: module.path ? adminPath(module.path) : null }))
}
