import { publicPaths } from '../constants/routePaths.js'
import { isOnboardingPreview, previewRouterBase } from '../modules/onboarding-preview/previewConfig.js'
import { notifySessionExpired, sessionEpoch } from '../modules/sessions/services/sessionEvents.js'

const apiOrigin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
const routerBase = isOnboardingPreview ? previewRouterBase : import.meta.env.BASE_URL.replace(/\/$/, '')
const demoRoot = (routerBase + publicPaths.demo).toLowerCase()

async function requestJson(method, path, data, { credentials = 'include', csrfToken, headers, signal, sessionRequired, ...options } = {}) {
  const pathname = window.location.pathname.toLowerCase()
  if (pathname === demoRoot || pathname.startsWith(demoRoot + '/')) {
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
  const response = await fetch(apiOrigin + path, {
    ...options,
    method,
    credentials,
    headers: requestHeaders,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: method === 'POST' ? JSON.stringify(data) : undefined,
  })
  if (sessionRequired && response.status === 401 && !signal?.aborted) notifySessionExpired(requestEpoch)
  return response
}

export function postJson(path, data, options) {
  return requestJson('POST', path, data, options)
}

export function getJson(path, options) {
  return requestJson('GET', path, undefined, options)
}
