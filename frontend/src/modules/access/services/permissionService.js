// No backend endpoint for organisation-scoped permissions yet.
// Returns empty until the backend implements /api/organisations/:orgId/access/permissions.
export async function listPermissions(orgId, { signal } = {}) {
  return []
}
export async function getEffectivePermissions(orgId, userId, { signal } = {}) {
  return []
}
export async function assignPermissions(orgId, payload, { csrfToken, signal } = {}) {
  return null
}
