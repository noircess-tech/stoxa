import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listRoles } from '../services/roleService.js'
import { useAccessResource } from './useAccessResource.js'

export function useRoles() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listRoles(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.roles || raw?.records || []
  return { ...resource, items, orgId }
}

export default useRoles
