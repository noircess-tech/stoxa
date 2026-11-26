import { randomUUID } from 'node:crypto'

// Request-scoped identifier so a 5xx log line can be tied to one request.
// Phase 2 replaces this with the logger written to src/config/logger.js.
export function requestId(request, response, next) {
  const supplied = request.get('X-Request-Id')
  request.id = supplied && /^[\w-]{8,128}$/.test(supplied) ? supplied : randomUUID()
  response.set('X-Request-Id', request.id)
  next()
}
