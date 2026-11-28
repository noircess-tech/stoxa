import { isOnboardingPreview } from '../modules/onboarding-preview/previewConfig.js'

const configuredApiUrl = (import.meta.env.VITE_API_URL ?? '').trim()
const apiOrigin = configuredApiUrl.replace(/\/+$/, '')

async function requestJson(method, path, data, { credentials = 'include', csrfToken, headers, signal, ...options } = {}) {
  if (import.meta.env.DEV && isOnboardingPreview) {
    const { previewRequest } = await import('../modules/onboarding-preview/previewApi.js')
    signal?.throwIfAborted()
    return previewRequest(method, path, data)
  }

  if (import.meta.env.PROD && !configuredApiUrl) {
    throw new Error('Set VITE_API_URL to the API origin, or to / for a same-origin API.')
  }

  const requestHeaders = new Headers(headers)
  requestHeaders.set('Accept', 'application/json')
  if (method === 'POST') {
    requestHeaders.set('Content-Type', 'application/json')
    if (csrfToken) requestHeaders.set('X-CSRF-Token', csrfToken)
  }

  const timeout = AbortSignal.timeout(15000)
  return fetch(apiOrigin + path, {
    ...options,
    method,
    credentials,
    headers: requestHeaders,
    signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
    body: method === 'POST' ? JSON.stringify(data) : undefined,
  })
}

export function postJson(path, data, options) {
  return requestJson('POST', path, data, options)
}

export function getJson(path, options) {
  return requestJson('GET', path, undefined, options)
}
