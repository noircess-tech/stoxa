import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/permissions`
const enc = v => encodeURIComponent(v)

export async function listPermissions(orgId, { signal } = {}) {
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load permissions.')
}
export async function getEffectivePermissions(orgId, userId, { signal } = {}) {
  return expectJson(await getJson(`${base(orgId)}/effective/${enc(userId)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load effective permissions.')
}
export async function assignPermissions(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base(orgId)}/assign`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not assign permissions.')
}
