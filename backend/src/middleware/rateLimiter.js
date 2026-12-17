import { createHash } from 'node:crypto'
import { AppError, tooManyRequests } from '../utils/AppError.js'

/**
 * Fixed-window limiter: shared PostgreSQL counters in production.
 *
 * Local development uses memory; production fails closed if shared storage is unavailable.
 */
const buckets = new Map()
let limiterSequence = 0

export function createRateLimiter({ windowMs, max, code = 'RATE_LIMITED', message = 'Too many requests. Wait a moment before trying again.', key = (request) => request.ip, scope, consume }) {
  const namespace = scope ?? `${code}:${windowMs}:${max}:${limiterSequence++}`
  return function rateLimiter(request, response, next) {
    const now = Date.now()
    const bucketKey = createHash('sha256').update(`${namespace}:${key(request, response)}`).digest('hex')
    if (process.env.NODE_ENV === 'production' || consume) {
      const shared = consume ?? consumeSharedBucket
      Promise.resolve().then(() => shared(bucketKey, windowMs, now)).then(entry => {
        if (entry.count > max) return next(tooManyRequests(code, message, Math.max(1, Math.ceil((new Date(entry.resetAt).getTime() - now) / 1000))))
        return next()
      }, () => next(new AppError('RATE_LIMIT_UNAVAILABLE', 'Please try again shortly.', 503)))
      return
    }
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

// Atomic PostgreSQL counter shared by every Vercel instance. Hashes avoid retaining IP/email.
async function consumeSharedBucket(key, windowMs, now) {
  const { prisma } = await import('../config/database.js')
  const instant = new Date(now)
  const resetAt = new Date(now + windowMs)
  const rows = await prisma.$queryRaw`
    INSERT INTO "RateLimitBucket" ("key", "count", "resetAt") VALUES (${key}, 1, ${resetAt})
    ON CONFLICT ("key") DO UPDATE SET
      "count" = CASE WHEN "RateLimitBucket"."resetAt" <= ${instant} THEN 1 ELSE "RateLimitBucket"."count" + 1 END,
      "resetAt" = CASE WHEN "RateLimitBucket"."resetAt" <= ${instant} THEN ${resetAt} ELSE "RateLimitBucket"."resetAt" END
    RETURNING "count", "resetAt"`
  return rows[0]
}
