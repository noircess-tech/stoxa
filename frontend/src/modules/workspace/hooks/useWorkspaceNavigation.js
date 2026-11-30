import { organisationDashboardPath } from '../../../constants/routePaths.js'
import { useWorkspace } from './useWorkspace.js'

export function workspacePath(organisationId, destination = '') {
  const base = organisationDashboardPath(organisationId)
  return destination ? base + '/' + destination : base
}

export function useWorkspaceNavigation() {
  const { workspace } = useWorkspace()
  return destination => workspacePath(workspace.organisation.id, destination)
}
