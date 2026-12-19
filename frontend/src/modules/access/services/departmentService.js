import { getJson, postJson } from '../../../services/apiClient.js'
import { expectEmpty, expectJson } from '../../../services/apiRequest.js'
import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import {
  createDemoDepartment,
  deleteDemoDepartment,
  getDemoDepartment,
  listDemoDepartments,
  updateDemoDepartment,
} from '../../interactive-demo/services/demoAccessService.js'

const base = orgId => `/api/organisations/${encodeURIComponent(orgId)}/access/departments`
const enc = v => encodeURIComponent(v)

export async function listDepartments(orgId, { signal } = {}) {
  if (isDemoModeActive()) return listDemoDepartments()
  return expectJson(await getJson(base(orgId), { signal, cache: 'no-store', sessionRequired: true }), 'We could not load departments.')
}
export async function getDepartment(orgId, id, { signal } = {}) {
  if (isDemoModeActive()) return getDemoDepartment(id)
  return expectJson(await getJson(`${base(orgId)}/${enc(id)}`, { signal, cache: 'no-store', sessionRequired: true }), 'We could not load this department.')
}
export async function createDepartment(orgId, payload, { csrfToken, signal } = {}) {
  if (isDemoModeActive()) return createDemoDepartment(payload)
  return expectJson(await postJson(base(orgId), payload, { csrfToken, signal, sessionRequired: true }), 'We could not create this department.')
}
export async function updateDepartment(orgId, id, payload, { csrfToken, signal } = {}) {
  if (isDemoModeActive()) return updateDemoDepartment(id, payload)
  return expectJson(await postJson(`${base(orgId)}/${enc(id)}`, payload, { csrfToken, signal, sessionRequired: true }), 'We could not save this department.')
}
export async function deleteDepartment(orgId, id, { csrfToken, signal } = {}) {
  if (isDemoModeActive()) return deleteDemoDepartment(id)
  return expectEmpty(await postJson(`${base(orgId)}/${enc(id)}/remove`, {}, { csrfToken, signal, sessionRequired: true }), 'We could not remove this department.')
}
