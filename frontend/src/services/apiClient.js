import { isNative } from '../mobile/platform.js'
import { readNativeToken } from '../mobile/native/sessionStorage.js'
import { publicPaths } from '../constants/routePaths.js'
import { isDemoModeActive } from '../modules/interactive-demo/demoMode.js'
import { isOnboardingPreview, previewRouterBase } from '../modules/onboarding-preview/previewConfig.js'
import { notifySessionExpired, sessionEpoch } from '../modules/sessions/services/sessionEvents.js'

const apiOrigin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
const routerBase = isOnboardingPreview ? previewRouterBase : import.meta.env.BASE_URL.replace(/\/$/, '')
const demoRoot = (routerBase + publicPaths.demo).toLowerCase()

export async function authenticatedFetch(path, options = {}) {
  if (!path.startsWith('/api/') || path.includes('\\') || path.startsWith('//')) throw new Error('Invalid API path.')
  if (!isNative) return fetch(apiOrigin + path, options)
  const origin = new URL(apiOrigin)
  if (origin.protocol !== 'https:' || origin.username || origin.password || origin.pathname !== '/' || origin.search || origin.hash) throw new Error('Native API requires an HTTPS origin.')
  const headers = new Headers(options.headers)
  headers.delete('Authorization')
  const epoch = sessionEpoch()
  const anonymous = ['/api/auth/organisation/login', '/api/auth/organisation/signup', '/api/auth/organisation/email-verification/verify', '/api/auth/organisation/email-verification/resend'].includes(path) || path.startsWith('/api/auth/organisation/password-reset/')
  const token = anonymous ? null : await readNativeToken()
  options.signal?.throwIfAborted()
  if (epoch !== sessionEpoch()) throw new Error('Session changed before request.')
  if (token) headers.set('Authorization', 'Bearer ' + token)
  return fetch(origin.origin + path, { ...options, headers, credentials: 'omit', redirect: 'error' })
}

async function requestJson(method, path, data, { credentials = 'include', csrfToken, headers, signal, sessionRequired, ...options } = {}) {
  const pathname = window.location.pathname.toLowerCase()
  if (isDemoModeActive() || pathname === demoRoot || pathname.startsWith(demoRoot + '/')) {
    return Response.json({ code: 'DEMO_API_DISABLED' }, { status: 403 })
  }
  if (import.meta.env.DEV && isOnboardingPreview) {
    const { previewRequest } = await import('../modules/onboarding-preview/previewApi.js')
    signal?.throwIfAborted()
    return previewRequest(method, path, data)
  }

  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (method === 'POST') {
    requestHeaders.set('Content-Type', 'application/json')
    if (csrfToken) requestHeaders.set('X-CSRF-Token', csrfToken)
  }

  const timeout = AbortSignal.timeout(15000)
  const requestEpoch = sessionEpoch()
  let response
  try { response = await authenticatedFetch(path, {
    ...options,
    method,
    credentials,
    headers: requestHeaders,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: method === 'POST' ? JSON.stringify(data) : undefined,
  }) } catch (cause) {
    if (signal?.aborted) throw cause
    if (timeout.aborted) throw Object.assign(new Error('The request timed out. Check your connection and try again.'), { code: 'REQUEST_TIMEOUT', cause })
    if (cause instanceof TypeError) throw Object.assign(new Error('The service could not be reached. Check your connection and try again.'), { code: 'NETWORK_UNAVAILABLE', cause })
    throw cause
  }
  if (sessionRequired && response.status === 401 && !signal?.aborted) notifySessionExpired(requestEpoch)
  return response
}

export function postJson(path, data, options) {
  return requestJson('POST', path, data, options)
}

export function getJson(path, options) {
  return requestJson('GET', path, undefined, options)
}
