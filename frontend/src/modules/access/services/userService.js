import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/users`
const enc = v => encodeURIComponent(v)

export async function listUsers(orgId, { signal } = {}) {
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load users.')
}
export async function getUser(orgId, userId, { signal } = {}) {
  return expectJson(await getJson(`${base(orgId)}/${enc(userId)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load this user.')
}
export async function inviteUser(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base(orgId), payload, { csrfToken, signal, sessionRequired: true }), 'We could not add this user.')
}
export async function updateUser(orgId, userId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base(orgId)}/${enc(userId)}`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not save this user.')
}
export async function updateUserStatus(orgId, userId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base(orgId)}/${enc(userId)}/status`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not update user status.')
}
export async function removeUser(orgId, userId, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base(orgId)}/${enc(userId)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this user.')
}
