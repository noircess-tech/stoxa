import { getJson, postJson } from '../../../services/apiClient.js'

const administratorsPath = '/api/platform/administrators'

async function administratorRequest(send, fallback, statuses) {
  let response
  try {
    response = await send()
  } catch {
    throw new Error('The administrator service could not be reached. Please try again.')
  }
  const body = await response.json().catch(() => null)
  if ([404, 405, 501].includes(response.status)) {
    throw Object.assign(new Error('Administrator management is not available yet.'), { unavailable: true })
  }
  if (response.status === 401) throw new Error('Your admin session has ended. Sign in again.')
  if (response.status === 403) throw new Error('Only a Super Admin can manage administrators.')
  if (response.status === 429) throw new Error('Too many requests. Please wait and try again.')
  if (!statuses.includes(response.status)) {
    const message = response.status >= 400 && response.status < 500 && typeof body?.message === 'string'
      ? body.message : fallback
    throw Object.assign(new Error(message), { code: body?.code, status: response.status })
  }
  return body
}

export async function listAdministrators(signal) {
  const result = await administratorRequest(
    () => getJson(administratorsPath, { signal, cache: 'no-store' }),
    'We couldn’t load administrators. Please try again.', [200],
  )
  if (!Array.isArray(result?.administrators) || result.administrators.some(admin =>
    typeof admin?.adminId !== 'string' || !admin.adminId.trim())) {
    throw new Error('We couldn’t read the administrator directory.')
  }
  return result.administrators
}

export async function getAdministrator(adminId, signal) {
  const result = await administratorRequest(
    () => getJson(`${administratorsPath}/${encodeURIComponent(adminId)}`, { signal, cache: 'no-store' }),
    'We couldn’t load this administrator. Please try again.', [200],
  )
  if (!result?.administrator || typeof result.administrator !== 'object' || result.administrator.adminId !== adminId) {
    throw new Error('We couldn’t read this administrator.')
  }
  return result.administrator
}

export async function inviteAdministrator({ email, role }, csrfToken) {
  const result = await administratorRequest(
    () => postJson(administratorsPath, { email, role }, { csrfToken }),
    'We couldn’t send the invitation. Please try again.', [201, 202],
  )
  if (typeof result?.administrator?.adminId !== 'string' || !result.administrator.adminId.trim()) {
    throw new Error('We couldn’t confirm the administrator invitation.')
  }
  return result.administrator
}

export async function resendAdministratorInvitation(adminId, csrfToken) {
  await administratorRequest(
    () => postJson(`${administratorsPath}/${encodeURIComponent(adminId)}/invitation/resend`, {},
      { csrfToken }),
    'We couldn’t resend the invitation. Please try again.', [200, 202, 204],
  )
}

export async function updateAdministratorRole(adminId, role, csrfToken) {
  const result = await administratorRequest(
    () => postJson(`${administratorsPath}/${encodeURIComponent(adminId)}/role`, { role },
      { csrfToken }),
    'We couldn’t change the administrator role. Please try again.', [200],
  )
  if (!result?.administrator || typeof result.administrator.adminId !== 'string') {
    throw new Error('We couldn’t confirm the new administrator role.')
  }
  return result.administrator
}

export async function updateAdministratorStatus(adminId, action, reason, csrfToken) {
  const result = await administratorRequest(
    () => postJson(`${administratorsPath}/${encodeURIComponent(adminId)}/lifecycle`, { action, reason },
      { csrfToken }),
    'We couldn’t update this administrator. Please try again.', [200],
  )
  if (!result?.administrator || typeof result.administrator.adminId !== 'string') {
    throw new Error('We couldn’t confirm the administrator status change.')
  }
  return result.administrator
}

export async function updateAdministratorPermission(adminId, permission, enabled, csrfToken) {
  const result = await administratorRequest(
    () => postJson(`${administratorsPath}/${encodeURIComponent(adminId)}/permissions`, { permission, enabled },
      { csrfToken }),
    'We couldn’t update this administrator permission. Please try again.', [200],
  )
  if (!result?.administrator || typeof result.administrator.adminId !== 'string') {
    throw new Error('We couldn’t confirm the permission change.')
  }
  return result.administrator
}
