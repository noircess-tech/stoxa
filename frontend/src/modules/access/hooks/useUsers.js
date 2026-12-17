import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listUsers } from '../services/userService.js'
import { useAccessResource } from './useAccessResource.js'

export function useUsers() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listUsers(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.users || raw?.records || []
  return { ...resource, items, orgId }
}

export default useUsers
