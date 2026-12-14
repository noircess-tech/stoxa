import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listDepartments } from '../services/departmentService.js'
import { useAccessResource } from './useAccessResource.js'

export function useDepartments() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listDepartments(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.departments || raw?.records || []
  return { ...resource, items, orgId }
}

export default useDepartments
