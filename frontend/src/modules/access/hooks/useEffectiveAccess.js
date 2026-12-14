import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { getEffectivePermissions } from '../services/permissionService.js'
import { useAccessResource } from './useAccessResource.js'

export function useEffectiveAccess(userId) {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId || !userId) return Promise.resolve(null)
    return getEffectivePermissions(orgId, userId, { signal })
  }, [orgId, userId])
  return { ...resource, orgId }
}
export default useEffectiveAccess
