/**
 * Express error handler.
 *
 * Two shapes are emitted because the web client reads both:
 *  - `{ code, message }` for the auth and organisation flows
 *    (see frontend/src/modules/authentication/services/authApi.js)
 *  - `{ error }` for the public landing forms
 *    (see frontend/src/modules/landing/hooks/usePublicSubmission.js)
 *
 * `error` is set to `message` so either reader gets the same human text.
 */
export function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error)
  }

  if (error.code === 'P2002' && JSON.stringify(error.meta?.target ?? '').toLowerCase().includes('username')) {
    return response.status(409).json({ code: 'USERNAME_ALREADY_REGISTERED', message: 'That username is already registered.', error: 'That username is already registered.' })
  }

  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500

  if (status >= 500) {
    const requestId = request.id ? ` [${request.id}]` : ''
    console.error(`Unhandled error${requestId}:`, error)
  }

  const isOperational = error.name === 'AppError'

  // Never leak internals: an unexpected failure is always the same message.
  const message = isOperational
    ? error.message
    : status < 500
      ? 'Invalid request'
      : 'Internal server error'

  const code = isOperational
    ? error.code
    : status < 500
      ? 'INVALID_REQUEST'
      : 'INTERNAL_ERROR'

  if (isOperational && error.retryAfter !== null) {
    response.set('Retry-After', String(error.retryAfter))
  }

  const payload = { code, message, error: message }
  if (isOperational && error.details) payload.details = error.details

  return response.status(status).json(payload)
}
