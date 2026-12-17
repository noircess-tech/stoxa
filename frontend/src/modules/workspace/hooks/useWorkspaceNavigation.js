import { organisationDashboardPath, publicPaths, workspaceDirectRoute } from '../../../constants/routePaths.js'
import { useWorkspace } from './useWorkspace.js'

export function workspacePath(organisationId, destination = '', { adminPreview = false } = {}) {
  const base = adminPreview ? workspaceDirectRoute : organisationDashboardPath(organisationId)
  return destination ? base + '/' + destination : base
}

export function useWorkspaceNavigation() {
  const { workspace, demo, adminPreview } = useWorkspace()
  return destination => {
    if (!demo) {
      return workspacePath(workspace.organisation.id, destination, {
        adminPreview: Boolean(adminPreview || workspace.accessMode === 'ADMIN_PREVIEW'),
      })
    }
    return publicPaths.demo + (destination ? '/' + destination : '')
  }
}
