import { getJson, postJson } from '../../../services/apiClient.js'

const ownerAuth = '/api/auth/organisation'

function responseTiming(response) {
  const now = Date.now()
  const sentAt = Date.parse(response.headers.get('Date'))
  const offset = Number.isFinite(sentAt) ? now - sentAt : 0
  const retryAfter = response.headers.get('Retry-After')?.trim()
  const retryAt = /^\d+$/.test(retryAfter ?? '') ? now + Number(retryAfter) * 1000 : Date.parse(retryAfter) + offset
  return { offset, retryAt: Number.isFinite(retryAt) ? retryAt : 0 }
}

async function request(path, data, expectedStatus, unavailableMessage) {
  let response
  try {
    response = await postJson(ownerAuth + path, data)
  } catch {
    throw new Error(unavailableMessage)
  }

  const body = await response.json().catch(() => null)
  const timing = responseTiming(response)
  if (response.status === expectedStatus && body) return { body, ...timing }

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

export async function signInOwner({ email, password }) {
  const unavailable = 'Sign-in is temporarily unavailable. Please try again later.'
  let result
  try {
    const { body } = await request('/login', { email: email.trim(), password }, 200, unavailable)
    result = body
  } catch (error) {
    if (error.status === 429) throw new Error('Too many sign-in attempts. Wait a moment before trying again.', { cause: error })
    if (error.status === 403 && error.code === 'EMAIL_NOT_VERIFIED') {
      throw new Error('Verify your email address before signing in.', { cause: error })
    }
    if ([400, 401, 403, 422].includes(error.status)) {
      throw new Error('Check your username and password, then try again.', { cause: error })
    }
    throw new Error(unavailable, { cause: error })
  }

  return readSignedInAccount(result, unavailable)
}

function readSignedInAccount(result, unavailable) {
  const { account, csrfToken, emailVerified, accountStatus, organisationId, organisationName } = result ?? {}
  if (typeof account?.email !== 'string' || !account.email.trim() || emailVerified !== true ||
      accountStatus !== 'ACTIVE' || typeof csrfToken !== 'string' || !csrfToken.trim()) {
    throw new Error(unavailable)
  }

  return {
    account: {
      email: account.email,
      firstName: typeof account.firstName === 'string' ? account.firstName : '',
      lastName: typeof account.lastName === 'string' ? account.lastName : '',
      phoneNumber: typeof account.phoneNumber === 'string' ? account.phoneNumber : '',
    },
    csrfToken,
    organisationId: typeof organisationId === 'string' && organisationId.trim() ? organisationId : organisationId === null ? null : undefined,
    organisationName: typeof organisationName === 'string' ? organisationName : '',
  }
}

export async function getOwnerSession(signal) {
  const response = await getJson(ownerAuth + '/session', { signal, cache: 'no-store' })
  if (response.status === 401) return { signedOut: true }
  if ([404, 501].includes(response.status)) return {}

  const unavailable = 'We couldn’t restore your session. Try again.'
  if (!response.ok) throw new Error(unavailable)
  const result = await response.json().catch(() => null)
  return { session: readSignedInAccount(result, unavailable) }
}

export function resendOwnerCode(challengeId) {
  return requestChallenge('/email-verification/resend', { challengeId }, 'We couldn’t resend the code. Please try again.')
}

export async function verifyOwnerEmail(challengeId, code) {
  const unavailableMessage = 'We couldn’t verify your email. Please try again.'
  const { body: result } = await request('/email-verification/verify', { challengeId, code }, 200, unavailableMessage)
  if (result.nextStep !== 'REGISTER_ORGANISATION' || result.emailVerified !== true || result.accountStatus !== 'ACTIVE' ||
      typeof result.csrfToken !== 'string' || !result.csrfToken.trim()) {
    throw new Error(unavailableMessage)
  }
  return result.csrfToken
}
