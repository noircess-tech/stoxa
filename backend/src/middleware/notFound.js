export function notFound(_request, response) {
  // Same envelope as errorHandler so a client never has to special-case 404.
  response.status(404).json({
    code: 'ROUTE_NOT_FOUND',
    message: 'Route not found',
    error: 'Route not found',
  })
}
