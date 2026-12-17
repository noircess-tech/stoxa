// No backend endpoint for organisation-scoped business units yet.
// Returns empty until the backend implements /api/organisations/:orgId/access/business-units.
export async function listBusinessUnits(orgId, { signal } = {}) {
  return []
}
export async function getBusinessUnit(orgId, id, { signal } = {}) {
  return null
}
export async function createBusinessUnit(orgId, payload, { csrfToken, signal } = {}) {
  return null
}
export async function updateBusinessUnit(orgId, id, payload, { csrfToken, signal } = {}) {
  return null
}
export async function deleteBusinessUnit(orgId, id, { csrfToken, signal } = {}) {
  return null
}
