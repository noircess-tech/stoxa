import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listModuleAssignments } from '../services/moduleAccessService.js'
import { useAccessResource } from './useAccessResource.js'

export function useModuleAssignments() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listModuleAssignments(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.moduleAssignments || raw?.records || []
  return { ...resource, items, orgId }
}

export default useModuleAssignments
