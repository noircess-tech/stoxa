import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/business-units`
const enc = v => encodeURIComponent(v)

export async function listBusinessUnits(orgId, { signal } = {}) {
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load business units.')
}
export async function getBusinessUnit(orgId, id, { signal } = {}) {
  return expectJson(await getJson(`${base(orgId)}/${enc(id)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load this business unit.')
}
export async function createBusinessUnit(orgId, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(base(orgId), payload, { csrfToken, signal, sessionRequired: true }), 'We could not create this business unit.')
}
export async function updateBusinessUnit(orgId, id, payload, { csrfToken, signal } = {}) {
  return expectJson(await postJson(`${base(orgId)}/${enc(id)}`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not save this business unit.')
}
export async function deleteBusinessUnit(orgId, id, { csrfToken, signal } = {}) {
  return expectEmpty(await postJson(`${base(orgId)}/${enc(id)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this business unit.')
}
