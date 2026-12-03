import { organisationDashboardPath, publicPaths } from '../../../constants/routePaths.js'
import { useWorkspace } from './useWorkspace.js'

export function workspacePath(organisationId, destination = '') {
  const base = organisationDashboardPath(organisationId)
  return destination ? base + '/' + destination : base
}

export function useWorkspaceNavigation() {
  const { workspace, demo } = useWorkspace()
  return destination => {
    if (!demo) return workspacePath(workspace.organisation.id, destination)
    return publicPaths.demo + (destination ? '/' + destination : '')
  }
}
