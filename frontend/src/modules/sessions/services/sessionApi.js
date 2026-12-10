import { sessionEpoch } from './sessionEvents.js'
import { isNative } from '../../../mobile/platform.js'
import { saveNativeToken, clearNativeToken } from '../../../mobile/native/sessionStorage.js'
import { getJson, postJson } from '../../../services/apiClient.js'

const authPath = '/api/auth/organisation'

export function readSessionExpiry(value, offset = 0) {
  const time = typeof value === 'string' ? Date.parse(value) : NaN
  return Number.isFinite(time) ? time + offset : null
}

async function sessionRequest(request, message) {
  let response
  try {
    response = await request()
  } catch (cause) {
    throw new Error(message, { cause })
  }
  if (response.status === 429) throw new Error('Too many requests. Wait a moment and try again.')
  return response
}

export async function refreshOwnerSession(csrfToken, signal) {
  const epoch = sessionEpoch()
  const message = 'We couldn’t extend your session. Try again.'
  const response = await sessionRequest(
    () => postJson(`${authPath}/session/refresh`, {}, { csrfToken, signal, sessionRequired: true }), message,
  )
  if (response.status === 404 || response.status === 501) {
    throw Object.assign(new Error('Session renewal is unavailable. You can sign in again when this session ends.'), { unsupported: true })
  }
  const result = await response.json().catch(() => null)
  const serverTime = Date.parse(response.headers.get('Date'))
  const offset = Number.isFinite(serverTime) ? Date.now() - serverTime : 0
  const sessionExpiresAt = readSessionExpiry(result?.sessionExpiresAt, offset)
  if (response.status !== 200 || !sessionExpiresAt || sessionExpiresAt <= Date.now() ||
      typeof result?.csrfToken !== 'string' || !result.csrfToken.trim()) throw new Error(message)
  if (signal?.aborted || epoch !== sessionEpoch()) throw new Error('Session changed during renewal.')
  if (isNative && result.sessionToken) await saveNativeToken(result.sessionToken)
  if (signal?.aborted || epoch !== sessionEpoch()) throw new Error('Session changed during renewal.')
  return { sessionExpiresAt, csrfToken: result.csrfToken }
}

export async function signOutOwner(csrfToken, signal) {
  const epoch = sessionEpoch()
  const message = 'We couldn’t sign you out. Try again.'
  const response = await sessionRequest(() => postJson(`${authPath}/logout`, {}, { csrfToken, signal }), message)
  if (response.status !== 204 && response.status !== 401) throw new Error(message)
  if (isNative && epoch === sessionEpoch()) await clearNativeToken()
}

export async function listOwnerSessions(signal) {
  const message = 'We couldn’t load your sessions. Try again.'
  const response = await sessionRequest(
    () => getJson(`${authPath}/sessions`, { signal, cache: 'no-store', sessionRequired: true }), message,
  )
  const result = await response.json().catch(() => null)
  const sessions = result?.sessions
  if (!response.ok || !Array.isArray(sessions) || sessions.some(session =>
    typeof session?.id !== 'string' || !session.id.trim() || typeof session.current !== 'boolean') ||
      new Set(sessions.map(session => session.id)).size !== sessions.length ||
      sessions.filter(session => session.current).length !== 1) throw new Error(message)

  return sessions.map(session => ({
    id: session.id,
    current: session.current,
    deviceName: typeof session.deviceName === 'string' ? session.deviceName.trim() : '',
    createdAt: readSessionExpiry(session.createdAt),
    lastSeenAt: readSessionExpiry(session.lastSeenAt),
    expiresAt: readSessionExpiry(session.expiresAt),
  })).sort((first, second) => Number(second.current) - Number(first.current) || (second.lastSeenAt ?? 0) - (first.lastSeenAt ?? 0))
}

export async function revokeOwnerSession(id, csrfToken, signal) {
  const message = 'We couldn’t end that session. Try again.'
  const response = await sessionRequest(
    () => postJson(`${authPath}/sessions/${encodeURIComponent(id)}/revoke`, {}, { csrfToken, signal, sessionRequired: true }), message,
  )
  if (response.status !== 204) throw new Error(message)
}
