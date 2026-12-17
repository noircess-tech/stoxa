/**
 * Every failure the API produces intentionally should be an AppError.
 * Anything else reaching the handler is a bug and becomes a generic 500.
 *
 * The `code` is a stable machine-readable string clients switch on.
 * The `message` is safe to show a user.
 */
export class AppError extends Error {
  constructor(code, message, status, options = {}) {
    super(message)
    this.name = 'AppError'
    this.code = code
    this.status = status
    this.retryAfter = options.retryAfter ?? null
    this.details = options.details ?? null
  }
}

export const badRequest = (code, message, details) =>
  new AppError(code, message, 400, { details })

export const unauthenticated = (code = 'UNAUTHENTICATED', message = 'Sign in to continue.') =>
  new AppError(code, message, 401)

export const forbidden = (code = 'FORBIDDEN', message = 'You do not have access to this resource.') =>
  new AppError(code, message, 403)

export const notFound = (code = 'NOT_FOUND', message = 'Resource not found.') =>
  new AppError(code, message, 404)

export const conflict = (code, message) =>
  new AppError(code, message, 409)

export const tooManyRequests = (code, message, retryAfter) =>
  new AppError(code, message, 429, { retryAfter })
