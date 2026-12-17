export class ApiError extends Error {
  constructor(message, { status = 0, code = '', details = null, cause } = {}) {
    super(message, cause ? { cause } : undefined)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

function messageForStatus(status) {
  if (status === 400) return 'The request was invalid. Check the details and try again.'
  if (status === 401) return 'Your session has expired. Sign in again.'
  if (status === 403) return 'You do not have permission to do this.'
  if (status === 404) return 'The requested item could not be found.'
  if (status === 409) return 'This change conflicts with the current state. Refresh and try again.'
  if (status === 422) return 'Some details need attention before continuing.'
  if (status === 429) return 'Too many requests. Wait a moment and try again.'
  if (status >= 500) return 'The service is unavailable right now. Try again in a moment.'
  return 'The request could not be completed. Try again.'
}

export async function parseJson(response) {
  return response.json().catch(() => null)
}

export async function expectJson(response, fallbackMessage) {
  const data = await parseJson(response)
  if (response.ok) return data
  const message = typeof data?.message === 'string' && data.message.trim()
    ? data.message
    : typeof data?.error === 'string' && data.error.trim()
      ? data.error
      : fallbackMessage || messageForStatus(response.status)
  throw new ApiError(message, {
    status: response.status,
    code: typeof data?.code === 'string' ? data.code : '',
    details: data?.details ?? null,
  })
}

export async function expectEmpty(response, fallbackMessage) {
  if (response.ok || response.status === 204) return null
  return expectJson(response, fallbackMessage)
}
