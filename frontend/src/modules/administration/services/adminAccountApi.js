import { getJson, postJson } from '../../../services/apiClient.js'

const accountPath = '/api/platform/account'

async function accountRequest(send, fallback, expectedStatuses) {
  let response
  try {
    response = await send()
  } catch {
    throw new Error('The account service could not be reached. Please try again.')
  }

  const body = await response.json().catch(() => null)
  if ([404, 405, 501].includes(response.status)) {
    throw Object.assign(new Error('Account management is not available yet.'), { unavailable: true })
  }
  if (response.status === 401) throw new Error('Your admin session has ended. Sign in again.')
  if (response.status === 403) throw new Error('Your account does not have permission for this action.')
  if (response.status === 429) throw new Error('Too many requests. Please wait and try again.')
  if (!expectedStatuses.includes(response.status)) {
    const message = response.status >= 400 && response.status < 500 && typeof body?.message === 'string'
      ? body.message : fallback
    throw Object.assign(new Error(message), { code: body?.code, status: response.status })
  }
  return body
}

function readAccount(result) {
  const account = result?.account
  if (!account || typeof account !== 'object' || typeof account.email !== 'string') {
    throw new Error('We couldn’t read your admin account. Please try again.')
  }
  return account
}

export async function getAdminAccount(signal) {
  const result = await accountRequest(
    () => getJson(accountPath, { signal, cache: 'no-store' }),
    'We couldn’t load your admin account. Please try again.', [200],
  )
  return readAccount(result)
}

export async function saveAdminProfile(values, csrfToken, signal) {
  const result = await accountRequest(
    () => postJson(`${accountPath}/profile`, values, { csrfToken, signal }),
    'We couldn’t save your profile. Please try again.', [200],
  )
  return readAccount(result)
}

export async function uploadAdminProfilePhoto(file, csrfToken) {
  const origin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
  const body = new FormData()
  body.set('photo', file)
  let response
  try {
    response = await fetch(`${origin}${accountPath}/profile-photo`, {
      method: 'POST', credentials: 'include', headers: { 'X-CSRF-Token': csrfToken },
      body, signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error('We couldn’t upload your photo. Please try again.')
  }
  if ([404, 405, 501].includes(response.status)) {
    throw Object.assign(new Error('Profile photo uploads are not available yet.'), { unavailable: true })
  }
  if (response.status === 401) throw new Error('Your admin session has ended. Sign in again.')
  if (response.status === 403) throw new Error('Your account does not have permission to upload a photo.')
  const result = await response.json().catch(() => null)
  if (response.status !== 200) throw new Error('We couldn’t upload your photo. Please try again.')
  return readAccount(result)
}

export async function removeAdminProfilePhoto(csrfToken) {
  const result = await accountRequest(
    () => postJson(`${accountPath}/profile-photo/remove`, {}, { csrfToken }),
    'We couldn’t remove your photo. Please try again.', [200],
  )
  return readAccount(result)
}

export async function changeAdminPassword(values, csrfToken, signal) {
  await accountRequest(
    () => postJson(`${accountPath}/password`, values, { csrfToken, signal }),
    'We couldn’t change your password. Please try again.', [200, 204],
  )
}
