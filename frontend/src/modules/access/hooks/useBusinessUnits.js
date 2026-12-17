import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'
import { listBusinessUnits } from '../services/businessUnitService.js'
import { useAccessResource } from './useAccessResource.js'

export function useBusinessUnits() {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const resource = useAccessResource(({ signal }) => {
    if (!orgId) return Promise.resolve([])
    return listBusinessUnits(orgId, { signal })
  }, [orgId])
  const raw = resource.data
  const items = Array.isArray(raw)
    ? raw
    : raw?.items || raw?.data || raw?.businessUnits || raw?.records || []
  return { ...resource, items, orgId }
}

export default useBusinessUnits
