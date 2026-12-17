import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listPermissions } from '../services/permissionService.js'
import { useAccessResource } from './useAccessResource.js'

export function usePermissions() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listPermissions(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.permissions || raw?.records || []
  return { ...resource, items, orgId }
}

export default usePermissions
