import { getJson, postJson } from '../../../services/apiClient.js'

// Sprint 02 platform contract. These endpoints are intentionally separate from
// organisation authentication; a platform invitation never creates a tenant.
const base = '/api/auth/platform'

const unavailable = 'The Admin Portal is temporarily unavailable. Please try again later.'

async function send(method, path, payload, { csrfToken, signal } = {}) {
  let response
  try {
    response = method === 'GET'
      ? await getJson(base + path, { signal, cache: 'no-store' })
      : await postJson(base + path, payload, { csrfToken, signal })
  } catch (cause) {
    if (signal?.aborted) throw cause
    throw new Error(unavailable, { cause })
  }

  const body = response.status === 204 ? null : await response.json().catch(() => null)
  if (response.ok) return { status: response.status, body }

  let message = unavailable
  if (response.status === 429) message = 'Too many attempts. Wait a moment before trying again.'
  if (response.status === 401) message = 'Your session has expired. Sign in again.'
  if (response.status === 403) message = 'You do not have access to this administrator action.'
  if (response.status === 410) message = 'This link or code has expired. Request a new invitation.'
  if (![404, 405, 501].includes(response.status) && typeof body?.message === 'string' && body.message.trim()) {
    message = body.message.trim()
  }
  throw Object.assign(new Error(message), { status: response.status, code: body?.code, field: body?.field })
}

function validText(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null
}

function validExpiry(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value)) ? value : null
}

function readInvitation(body) {
  const invitation = body?.invitation
  if (!validText(invitation?.email) || !validText(invitation?.role) || !validText(invitation?.adminId)) {
    throw new Error(unavailable)
  }
  return {
    email: invitation.email,
    role: invitation.role,
    adminId: invitation.adminId,
    existingAccount: invitation.existingAccount === true,
    expiresAt: validExpiry(invitation.expiresAt),
  }
}

function readSession(body) {
  const admin = body?.admin
  const csrfToken = validText(body?.csrfToken)
  const adminId = validText(admin?.adminId)
  const role = validText(admin?.role)
  if (!adminId || !role || !validText(admin?.email) || !csrfToken) throw new Error(unavailable)
  return {
    account: {
      adminId,
      email: admin.email,
      username: validText(admin.username) ?? '',
      status: validText(admin.status) ?? validText(body.accountStatus),
      firstName: validText(admin.firstName) ?? '',
      lastName: validText(admin.lastName) ?? '',
      phoneNumber: validText(admin.phoneNumber) ?? '',
      jobTitle: validText(admin.jobTitle) ?? '',
      profilePhotoUrl: validText(admin.profilePhotoUrl),
    },
    adminId,
    role,
    permissions: Array.isArray(admin.permissions) ? admin.permissions.filter(value => typeof value === 'string') : [],
    csrfToken,
    sessionExpiresAt: validExpiry(body.sessionExpiresAt),
  }
}

export async function getAdminSession(signal) {
  try {
    const { body } = await send('GET', '/session', null, { signal })
    return readSession(body)
  } catch (error) {
    if (error.status === 401) return null
    throw error
  }
}

export async function signInAdmin({ identifier, password }) {
  try {
    const { body } = await send('POST', '/login', { identifier: identifier.trim(), password })
    return readSession(body)
  } catch (error) {
    if ([400, 401, 422].includes(error.status)) {
      throw new Error('Check your username or email and password, then try again.', { cause: error })
    }
    if (error.status === 403) {
      throw new Error('This administrator account is not active. Complete setup or contact a Super Admin.', { cause: error })
    }
    throw error
  }
}

export async function signOutAdmin(csrfToken) {
  const { status } = await send('POST', '/logout', {}, { csrfToken })
  if (status !== 200 && status !== 204) throw new Error(unavailable)
}

export async function refreshAdminSession(csrfToken) {
  const { body } = await send('POST', '/session/refresh', {}, { csrfToken })
  return readSession(body)
}

export async function validateAdminInvitation(token) {
  const { body } = await send('GET', '/invitations/validate?token=' + encodeURIComponent(token))
  return readInvitation(body)
}

export async function verifyAdminInvitation(token, code) {
  const { body } = await send('POST', '/invitations/verify', { token, code })
  const setupToken = validText(body?.setupToken)
  const expiresAt = validExpiry(body?.expiresAt)
  if (!setupToken || !expiresAt) throw new Error(unavailable)
  return { setupToken, expiresAt, invitation: readInvitation(body) }
}

export async function resendAdminInvitation(token) {
  const { status } = await send('POST', '/invitations/resend', { token })
  if (status !== 202) throw new Error(unavailable)
}

export async function completeAdminSetup({ setupToken, username, password, firstName, lastName, phoneNumber, jobTitle, currentPassword, acceptPlatformRole }) {
  const { status, body } = await send('POST', '/invitations/complete', {
    setupToken, username: username?.trim().toLowerCase(), password, currentPassword, acceptPlatformRole,
    firstName: firstName?.trim(), lastName: lastName?.trim(),
    phoneNumber: phoneNumber?.trim(), jobTitle: jobTitle?.trim(),
  })
  if (status !== 200 || body?.status !== 'ACTIVE') throw new Error(unavailable)
}

export async function startAdminRecovery(identifier) {
  const { status, body } = await send('POST', '/password-reset/request', { identifier: identifier.trim() })
  if (status !== 202 || !validText(body?.challengeId) || !validExpiry(body?.expiresAt)) throw new Error(unavailable)
  return { challengeId: body.challengeId, expiresAt: body.expiresAt }
}

export async function resendAdminRecovery(challengeId) {
  const { status, body } = await send('POST', '/password-reset/resend', { challengeId })
  if (status !== 202 || !validText(body?.challengeId) || !validExpiry(body?.expiresAt)) throw new Error(unavailable)
  return { challengeId: body.challengeId, expiresAt: body.expiresAt }
}

export async function verifyAdminRecovery(challengeId, code) {
  const { body } = await send('POST', '/password-reset/verify', { challengeId, code })
  if (!validText(body?.resetToken) || !validExpiry(body?.expiresAt)) throw new Error(unavailable)
  return { resetToken: body.resetToken, expiresAt: body.expiresAt }
}

export async function finishAdminRecovery(resetToken, password) {
  const { status } = await send('POST', '/password-reset/complete', { resetToken, password })
  if (status !== 200 && status !== 204) throw new Error(unavailable)
}
