import { getJson, postJson } from '../../../services/apiClient.js'
import { expectJson } from '../../../services/apiRequest.js'
import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import {
  assignDemoPermissions,
  getDemoEffectivePermissions,
  listDemoPermissions,
} from '../../interactive-demo/services/demoAccessService.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/permissions`
const enc = v => encodeURIComponent(v)

export async function listPermissions(orgId, { signal } = {}) {
  if (isDemoModeActive()) return listDemoPermissions()
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load permissions.')
}
export async function getEffectivePermissions(orgId, userId, { signal } = {}) {
  if (isDemoModeActive()) return getDemoEffectivePermissions(userId)
  return expectJson(await getJson(`${base(orgId)}/effective/${enc(userId)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load effective permissions.')
}
export async function assignPermissions(orgId, payload, { csrfToken, signal } = {}) {
  if (isDemoModeActive()) return assignDemoPermissions(payload)
  return expectJson(await postJson(`${base(orgId)}/assign`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not assign permissions.')
}
