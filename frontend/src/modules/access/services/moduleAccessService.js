import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/modules`
const enc = v => encodeURIComponent(v)

export async function listModuleAssignments(orgId, { signal } = {}) {
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load module assignments.')
}
export async function assignModule(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base(orgId), payload, { csrfToken, signal, sessionRequired: true }), 'We could not assign this module.')
}
export async function unassignModule(orgId, assignmentId, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base(orgId)}/${enc(assignmentId)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this module assignment.')
}
