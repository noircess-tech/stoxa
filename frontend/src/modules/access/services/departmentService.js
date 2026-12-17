// No backend endpoint for organisation-scoped departments yet.
// Returns empty until the backend implements /api/organisations/:orgId/access/departments.
export async function listDepartments(orgId, { signal } = {}) {
  return []
}
export async function getDepartment(orgId, id, { signal } = {}) {
  return null
}
export async function createDepartment(orgId, payload, { csrfToken, signal } = {}) {
  return null
}
export async function updateDepartment(orgId, id, payload, { csrfToken, signal } = {}) {
  return null
}
export async function deleteDepartment(orgId, id, { csrfToken, signal } = {}) {
  return null
}
