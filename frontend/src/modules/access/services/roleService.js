import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = '/api/platform/administrators'
const enc = v => encodeURIComponent(v)

export async function listRoles(orgId, { signal } = {}) {
  const data = await expectJson(await getJson(base, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load roles.')
  const admins = data.administrators || data || []
  const roles = [...new Set(admins.map(a => a.role).filter(Boolean))]
  return roles.map(role => ({ id: role, name: role, description: `${role} role` }))
}
export async function getRole(orgId, roleId, { signal } = {}) {
  return { id: roleId, name: roleId, description: `${roleId} role` }
}
export async function createRole(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base, payload, { csrfToken, signal, sessionRequired: true }), 'We could not create this role.')
}
export async function updateRole(orgId, roleId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base}/${enc(roleId)}`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not save this role.')
}
export async function deleteRole(orgId, roleId, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base}/${enc(roleId)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this role.')
}
