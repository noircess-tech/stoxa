import { getJson, postJson } from '../../../services/apiClient.js'
import { readSessionExpiry } from '../../sessions/services/sessionApi.js'

const ownerAuth = '/api/auth/organisation'

function publicLabel(value, prefix) {
  return typeof value === 'string' && new RegExp(`^${prefix}-[A-Z0-9]{8}$`).test(value) ? value : null
}

function responseTiming(response) {
  const now = Date.now()
  const sentAt = Date.parse(response.headers.get('Date'))
  const offset = Number.isFinite(sentAt) ? now - sentAt : 0
  const retryAfter = response.headers.get('Retry-After')?.trim()
  const retryAt = /^\d+$/.test(retryAfter ?? '') ? now + Number(retryAfter) * 1000 : Date.parse(retryAfter) + offset
  return { offset, retryAt: Number.isFinite(retryAt) ? retryAt : 0 }
}

async function request(path, data, expectedStatus, unavailableMessage, signal) {
  let response
  try {
    response = await postJson(ownerAuth + path, data, { signal })
  } catch {
    throw new Error(unavailableMessage)
  }

  const body = await response.json().catch(() => null)
  const timing = responseTiming(response)
  if (response.status === expectedStatus && (body || expectedStatus === 204)) return { body, ...timing }

  const message = response.status === 429
    ? 'Too many requests. Wait a moment before trying again.'
    : unavailableMessage
  const serverMessage = typeof body?.message === 'string' && body.message ? body.message : null
  const error = new Error(serverMessage ?? message)
  error.status = response.status
  error.code = body?.code
  error.retryAt = timing.retryAt
  throw error
}

async function requestChallenge(path, data, unavailableMessage) {
  const { body: challenge, offset, retryAt } = await request(path, data, 202, unavailableMessage)
  if (challenge.nextStep !== 'VERIFY_EMAIL' || typeof challenge.challengeId !== 'string' ||
      !challenge.challengeId || typeof challenge.expiresAt !== 'string' || !Number.isFinite(Date.parse(challenge.expiresAt))) {
    throw new Error(unavailableMessage)
  }
  return { id: challenge.challengeId, expiresAt: Date.parse(challenge.expiresAt) + offset, resendAt: retryAt }
}

export function createOwnerAccount(data) {
  return requestChallenge('/signup', data, 'We couldn’t start account registration. Please try again.')
}

export async function signInOwner({ username, password }) {
  const unavailable = 'Sign-in is temporarily unavailable. Please try again later.'
  let result
  try {
    result = await request('/login', { username: username.trim().toLowerCase(), password }, 200, unavailable)
  } catch (error) {
    if (error.status === 429) throw new Error('Too many sign-in attempts. Wait a moment before trying again.', { cause: error })
    if (error.status === 403 && error.code === 'EMAIL_NOT_VERIFIED') {
      throw new Error('Verify your email address before signing in.', { cause: error })
    }
    if ([400, 401, 403, 422].includes(error.status)) {
      throw new Error('Check your username or email and password, then try again.', { cause: error })
    }
    throw new Error(unavailable, { cause: error })
  }

  return readSignedInAccount(result.body, unavailable, result.offset)
}

function readSignedInAccount(result, unavailable, offset) {
  const {
    account, csrfToken, emailVerified, accountStatus, organisationId, organisationName, role,
    publicId, organisationPublicId, tenantId, accessMode, onboardingRequired, organisationRequired,
    subscriptionRequired, redirectTo, administrator, organisation, entitlements,
  } = result ?? {}
  if (typeof account?.email !== 'string' || !account.email.trim() || emailVerified !== true ||
      accountStatus !== 'ACTIVE' || typeof csrfToken !== 'string' || !csrfToken.trim()) {
    throw new Error(unavailable)
  }

  const normalizedAccessMode = accessMode === 'ADMIN_PREVIEW' ? 'ADMIN_PREVIEW' : 'STANDARD'
  const resolvedOrgId = typeof organisationId === 'string' && organisationId.trim()
    ? organisationId
    : typeof organisation?.id === 'string' && organisation.id.trim()
      ? organisation.id
      : organisationId === null ? null : undefined

  return {
    account: {
      publicId: publicLabel(account.publicId, 'ACC'),
      email: account.email,
      ...(typeof account.username === 'string' && account.username.trim() ? { username: account.username } : {}),
      firstName: typeof account.firstName === 'string' ? account.firstName : '',
      lastName: typeof account.lastName === 'string' ? account.lastName : '',
      phoneNumber: typeof account.phoneNumber === 'string' ? account.phoneNumber : '',
    },
    csrfToken,
    sessionExpiresAt: readSessionExpiry(result.sessionExpiresAt, offset),
    accessMode: normalizedAccessMode,
    onboardingRequired: typeof onboardingRequired === 'boolean' ? onboardingRequired : normalizedAccessMode !== 'ADMIN_PREVIEW',
    organisationRequired: typeof organisationRequired === 'boolean' ? organisationRequired : !resolvedOrgId,
    subscriptionRequired: typeof subscriptionRequired === 'boolean' ? subscriptionRequired : false,
    redirectTo: typeof redirectTo === 'string' && redirectTo.trim() ? redirectTo.trim() : null,
    administrator: normalizedAccessMode === 'ADMIN_PREVIEW' && administrator && typeof administrator.role === 'string'
      ? {
          adminId: typeof administrator.adminId === 'string' ? administrator.adminId : null,
          role: administrator.role.trim(),
          permissions: Array.isArray(administrator.permissions)
            ? administrator.permissions.filter(item => typeof item === 'string')
            : [],
        }
      : null,
    organisation: organisation && typeof organisation === 'object'
      ? {
          id: typeof organisation.id === 'string' ? organisation.id : resolvedOrgId ?? null,
          publicId: publicLabel(organisation.publicId ?? organisationPublicId, 'ORG'),
          tenantId: publicLabel(organisation.tenantId ?? tenantId, 'TNT'),
          name: typeof organisation.name === 'string' ? organisation.name : (typeof organisationName === 'string' ? organisationName : ''),
          type: typeof organisation.type === 'string' ? organisation.type : null,
          environment: typeof organisation.environment === 'string' ? organisation.environment : null,
          isInternal: organisation.isInternal === true,
          billingExempt: organisation.billingExempt === true,
          subscriptionExempt: organisation.subscriptionExempt === true,
        }
      : null,
    entitlements: entitlements && typeof entitlements === 'object'
      ? {
          moduleCodes: Array.isArray(entitlements.moduleCodes) ? entitlements.moduleCodes.filter(c => typeof c === 'string') : [],
          applicationIds: Array.isArray(entitlements.applicationIds) ? entitlements.applicationIds.filter(c => typeof c === 'string') : [],
          billingExempt: entitlements.billingExempt === true,
          subscriptionExempt: entitlements.subscriptionExempt === true,
        }
      : null,
    organisationId: resolvedOrgId,
    membershipPublicId: publicLabel(publicId, 'MBR'),
<<<<<<< HEAD
    organisationPublicId: publicLabel(organisationPublicId, 'ORG'),
    tenantId: publicLabel(tenantId, 'TNT'),
    sessionKind: result.sessionKind,
    organisationName: typeof organisationName === 'string' ? organisationName : '',
=======
    organisationPublicId: publicLabel(organisationPublicId ?? organisation?.publicId, 'ORG'),
    tenantId: publicLabel(tenantId ?? organisation?.tenantId, 'TNT'),
    organisationName: typeof organisationName === 'string' ? organisationName : (typeof organisation?.name === 'string' ? organisation.name : ''),
>>>>>>> frontend
    role: typeof role === 'string' && role.trim() ? role.trim() : null,
  }
}

export async function getOwnerSession(signal) {
  const response = await getJson(ownerAuth + '/session', { signal, cache: 'no-store' })
  if (response.status === 401) return { signedOut: true }
  if ([404, 501].includes(response.status)) return {}

  const unavailable = 'We couldn’t restore your session. Try again.'
  if (!response.ok) throw new Error(unavailable)
  const result = await response.json().catch(() => null)
  return { session: readSignedInAccount(result, unavailable, responseTiming(response).offset) }
}

export function resendOwnerCode(challengeId) {
  return requestChallenge('/email-verification/resend', { challengeId }, 'We couldn’t resend the code. Please try again.')
}

export async function verifyOwnerEmail(challengeId, code) {
  const unavailableMessage = 'We couldn’t verify your email. Please try again.'
  const { body: result, offset } = await request('/email-verification/verify', { challengeId, code }, 200, unavailableMessage)
  if (result.nextStep !== 'REGISTER_ORGANISATION' || result.emailVerified !== true || result.accountStatus !== 'ACTIVE' ||
      typeof result.csrfToken !== 'string' || !result.csrfToken.trim()) {
    throw new Error(unavailableMessage)
  }
  return { csrfToken: result.csrfToken, sessionExpiresAt: readSessionExpiry(result.sessionExpiresAt, offset),
    accountPublicId: publicLabel(result.account?.publicId, 'ACC') }
}

export async function saveOwnerProfile({ firstName, lastName, phoneNumber, username }, email, csrfToken) {
  const unavailable = 'We couldn’t save your account details. Try again.'
  const normalizedUsername = username.trim().toLowerCase()
  let response
  try {
    response = await postJson(ownerAuth + '/profile', {
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      phoneNumber: phoneNumber.trim(),
      username: normalizedUsername,
    }, { csrfToken, sessionRequired: true })
  } catch {
    throw new Error(unavailable)
  }
  if ([404, 405, 501].includes(response.status)) {
    throw new Error('Account editing is currently unavailable. You can continue onboarding.')
  }
  if ([401, 403].includes(response.status)) throw new Error('Sign in again to save your account details.')
  const result = await response.json().catch(() => null)
  const account = result?.account
  if (response.status === 409 && result?.code === 'USERNAME_ALREADY_REGISTERED') {
    throw Object.assign(new Error('This username is already taken. Choose a different one.'), { field: 'username' })
  }
  if (response.status !== 200 || typeof account?.email !== 'string' || account.email.toLowerCase() !== email.toLowerCase() ||
      account.username !== normalizedUsername ||
      !['firstName', 'lastName', 'phoneNumber'].every(field => typeof account[field] === 'string' && account[field].trim())) {
    throw new Error(unavailable)
  }
  const accountPublicId = publicLabel(account.publicId, 'ACC')
  return { ...(accountPublicId ? { publicId: accountPublicId } : {}), firstName: account.firstName,
    lastName: account.lastName, phoneNumber: account.phoneNumber, username: account.username }
}

const recoveryPath = '/password-reset'
const recoveryUnavailable = 'Password reset is temporarily unavailable. Try again later.'

async function recoveryRequest(action, data, status, signal) {
  try {
    return await request(recoveryPath + action, data, status, recoveryUnavailable, signal)
  } catch (cause) {
    if (cause.status === 429) {
      throw Object.assign(new Error('Too many attempts. Wait a moment before trying again.', { cause }), { retryAt: cause.retryAt })
    }
    if (action === '/verify' && (cause.status === 410 || cause.code === 'RESET_CODE_EXPIRED')) {
      throw Object.assign(new Error('This reset code has expired. Request a new code.', { cause }), { expired: true })
    }
    if (action === '/verify' && [400, 401, 403, 422].includes(cause.status)) {
      throw new Error('We couldn’t verify that code. Check it and try again.', { cause })
    }
    if (action === '/complete' && ([401, 403, 410].includes(cause.status) || cause.code === 'RESET_TOKEN_EXPIRED')) {
      throw Object.assign(new Error('Your password reset has expired. Request a new code.', { cause }), { expired: true })
    }
    if (action === '/complete' && [400, 422].includes(cause.status)) {
      throw new Error('We couldn’t use that password. Check the requirements and try again.', { cause })
    }
    throw new Error(recoveryUnavailable, { cause })
  }
}

async function startRecoveryChallenge(action, data, signal) {
  const { body: result, offset, retryAt } = await recoveryRequest(action, data, 202, signal)
  const expiresAt = typeof result.expiresAt === 'string' ? Date.parse(result.expiresAt) + offset : NaN
  if (typeof result.challengeId !== 'string' || !result.challengeId.trim() || !Number.isFinite(expiresAt)) {
    throw new Error(recoveryUnavailable)
  }
  return { id: result.challengeId, expiresAt, resendAt: retryAt }
}

export function requestPasswordReset(email, signal) {
  return startRecoveryChallenge('/request', { email }, signal)
}

export function resendPasswordReset(challengeId, signal) {
  return startRecoveryChallenge('/resend', { challengeId }, signal)
}

export async function verifyPasswordReset(challengeId, code, signal) {
  const { body: result, offset } = await recoveryRequest('/verify', { challengeId, code }, 200, signal)
  const expiresAt = typeof result.expiresAt === 'string' ? Date.parse(result.expiresAt) + offset : NaN
  if (typeof result.resetToken !== 'string' || !result.resetToken.trim() || !Number.isFinite(expiresAt)) {
    throw new Error(recoveryUnavailable)
  }
  return { token: result.resetToken, expiresAt }
}

export async function completePasswordReset(resetToken, password, signal) {
  await recoveryRequest('/complete', { resetToken, password }, 204, signal)
}
