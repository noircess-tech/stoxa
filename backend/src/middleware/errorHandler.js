export function errorHandler(error, _request, response, next) {
  if (response.headersSent) {
    return next(error)
  }

  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 600
    ? error.status
    : 500

  if (status >= 500) {
    console.error(error)
  }

  return response.status(status).json({
    error: status < 500 ? 'Invalid request' : 'Internal server error',
  })
}
