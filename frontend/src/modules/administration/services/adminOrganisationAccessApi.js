import { getJson } from '../../../services/apiClient.js'

// Contract reserved for the Tenant and Organisation sprint. A caller must use
// the backend's authorised list; arbitrary organisation IDs must never grant
// administrative access.
export async function getAuthorisedOrganisationContexts({ signal } = {}) {
  const response = await getJson('/api/admin/organisation-access', {
    signal,
    cache: 'no-store',
  })
  if (response.status === 404 || response.status === 501) return null
  if (!response.ok) throw Object.assign(new Error('We couldn’t load authorised organisations.'), { status: response.status })

  const result = await response.json().catch(() => null)
  if (!Array.isArray(result?.organisations) || !result.organisations.every(item =>
    typeof item?.id === 'string' && item.id && typeof item?.name === 'string' && item.name)) {
    throw new Error('We couldn’t load authorised organisations.')
  }
  return result.organisations
}
