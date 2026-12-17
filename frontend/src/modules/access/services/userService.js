import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = '/api/platform/administrators'
const enc = v => encodeURIComponent(v)

export async function listUsers(orgId, { signal } = {}) {
  const data = await expectJson(await getJson(base, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load users.')
  return data.administrators || data || []
}
export async function getUser(orgId, userId, { signal } = {}) {
  const data = await expectJson(await getJson(`${base}/${enc(userId)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load this user.')
  return data.administrator || data
}
export async function inviteUser(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base, { email: payload.email, role: payload.role }, { csrfToken, signal, sessionRequired: true }), 'We could not add this user.')
}
export async function updateUser(orgId, userId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base}/${enc(userId)}/role`, { role: payload.role }, { csrfToken, signal, sessionRequired: true }), 'We could not save this user.')
}
export async function updateUserStatus(orgId, userId, payload, { csrfToken, signal } = {}) {
  const action = payload.status === 'ACTIVE' ? 'REACTIVATE' : payload.status === 'SUSPENDED' ? 'SUSPEND' : 'DEACTIVATE'
  return expectJson(await postJson(`${base}/${enc(userId)}/lifecycle`, { action, reason: payload.reason || 'Status updated' }, { csrfToken, signal, sessionRequired: true }), 'We could not update user status.')
}
export async function removeUser(orgId, userId, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base}/${enc(userId)}/lifecycle`, { action: 'CANCEL_INVITATION', reason: 'Member removed' }, { csrfToken, signal, sessionRequired: true }), 'We could not remove this user.')
}
