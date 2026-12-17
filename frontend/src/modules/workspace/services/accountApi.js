import { postJson } from '../../../services/apiClient.js'

export async function changePassword({ currentPassword, password }) {
  const response = await postJson('/api/auth/organisation/change-password', {
    currentPassword,
    password,
  })
  if (!response.ok) {
    const result = await response.json().catch(() => null)
    const error = new Error(result?.message || 'Failed to change password.')
    error.code = result?.code || 'CHANGE_PASSWORD_FAILED'
    error.status = response.status
    throw error
  }
  return response
}
