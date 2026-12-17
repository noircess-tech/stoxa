// No backend endpoint for organisation-scoped module assignments yet.
// Returns empty until the backend implements /api/organisations/:orgId/access/modules.
export async function listModuleAssignments(orgId, { signal } = {}) {
  return []
}
export async function assignModule(orgId, payload, { csrfToken, signal } = {}) {
  return null
}
export async function unassignModule(orgId, assignmentId, { csrfToken, signal } = {}) {
  return null
}
