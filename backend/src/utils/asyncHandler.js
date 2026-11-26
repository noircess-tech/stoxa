/**
 * Wraps an async route handler so a rejected promise reaches Express's error
 * handler instead of becoming an unhandled rejection. Express 5 forwards
 * rejections on its own, but wrapping keeps behaviour explicit and identical
 * if a handler is ever mounted on a router built for Express 4 semantics.
 */
export const asyncHandler = (handler) => (request, response, next) =>
  Promise.resolve(handler(request, response, next)).catch(next)
