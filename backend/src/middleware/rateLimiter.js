import { tooManyRequests } from '../utils/AppError.js'

/**
 * Fixed-window in-memory limiter.
 *
 * Scope note: this is correct for a single process. It is NOT sufficient once
 * the API runs on more than one instance — move to Redis (src/config/redis.js)
 * before scaling horizontally, because per-process counters are trivially
 * bypassed by hitting another instance.
 */
const buckets = new Map()

export function createRateLimiter({ windowMs, max, code = 'RATE_LIMITED', message = 'Too many requests. Wait a moment before trying again.', key = (request) => request.ip }) {
  return function rateLimiter(request, response, next) {
    const now = Date.now()
    const bucketKey = key(request)
    const entry = buckets.get(bucketKey)

    if (!entry || entry.resetAt <= now) {
      buckets.set(bucketKey, { count: 1, resetAt: now + windowMs })
      return next()
    }

    entry.count += 1
    if (entry.count > max) {
      // Retry-After is required by the spec and read by the web client to drive
      // its countdown (see authApi.js -> responseTiming).
      return next(tooManyRequests(code, message, Math.max(1, Math.ceil((entry.resetAt - now) / 1000))))
    }

    return next()
  }
}

// Test seam: lets a suite start from a clean slate.
export function resetRateLimits() {
  buckets.clear()
}
