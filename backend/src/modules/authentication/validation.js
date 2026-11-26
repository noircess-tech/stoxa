import { AppError } from '../../utils/AppError.js'

export function typeCheckFailed() {
  throw new AppError('INVALID_REQUEST', 'Send a JSON object with the required fields.', 400)
}

/**
 * Runs a parser from *.validation.js and either returns its value or turns the
 * field map into the 400 response shape the web client understands.
 */
export function parseOrThrow(result) {
  if (result.ok) return result.value
  throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, {
    details: result.fields,
  })
}
