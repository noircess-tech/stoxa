import { getJson } from '../../../services/apiClient.js'
import { expectJson } from '../../../services/apiRequest.js'
import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import { listDemoAuditLogs } from '../../interactive-demo/services/demoAccessService.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/audit-logs`

export async function listAuditLogs(orgId, { signal } = {}) {
  if (isDemoModeActive()) return listDemoAuditLogs()
  return expectJson(
    await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }),
    'We could not load audit logs.'
  )
}
