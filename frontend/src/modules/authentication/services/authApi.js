import { postJson } from '../../../services/apiClient.js'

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
    response = await postJson(ownerAuth + path, data, {
      credentials: 'include',
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error(unavailableMessage)
  }

  const body = await response.json().catch(() => null)
  const timing = responseTiming(response)
  if (response.status === expectedStatus && body) return { body, ...timing }

  const message = response.status === 429
    ? 'Too many requests. Wait a moment before trying again.'
    : unavailableMessage
  const error = new Error(response.status === 400 && typeof body?.message === 'string' ? body.message : message)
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
