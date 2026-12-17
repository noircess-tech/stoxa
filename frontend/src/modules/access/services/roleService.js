import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/roles`
const enc = v => encodeURIComponent(v)

export async function listRoles(orgId, { signal } = {}) {
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load roles.')
}
export async function getRole(orgId, roleId, { signal } = {}) {
  return expectJson(await getJson(`${base(orgId)}/${enc(roleId)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load this role.')
}
export async function createRole(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base(orgId), payload, { csrfToken, signal, sessionRequired: true }), 'We could not create this role.')
}
export async function updateRole(orgId, roleId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base(orgId)}/${enc(roleId)}`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not save this role.')
}
export async function deleteRole(orgId, roleId, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base(orgId)}/${enc(roleId)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this role.')
}
