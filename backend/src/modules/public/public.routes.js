import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './public.controller.js'

/**
 * The only unauthenticated write endpoints in the API.
 *
 * There is no session to scope the rate limit to, so it keys on IP. Limits are
 * deliberately tight: a real visitor submits a contact form once, and the cost
 * of a false rejection is far below the cost of an open endpoint that can be
 * used to fill the table or send unlimited traffic.
 *
 * Note for deployment: the in-memory limiter is per-instance. Behind several
 * serverless instances the effective limit is per instance, which is acceptable
 * for these forms but is the reason a shared store is on the list for later.
 */
const contactLimiter = createRateLimiter({ scope: 'public:contactLimiter',
  windowMs: 60 * 60 * 1000,
  max: 5,
  code: 'CONTACT_RATE_LIMITED',
  message: 'You have sent several messages already. Try again later.',
})

const waitlistLimiter = createRateLimiter({ scope: 'public:waitlistLimiter',
  windowMs: 60 * 60 * 1000,
  max: 10,
  code: 'WAITLIST_RATE_LIMITED',
  message: 'Too many signups from this connection. Try again later.',
})

const router = Router()

router.post('/contact', contactLimiter, controller.submitContact)
router.post('/waitlist', waitlistLimiter, controller.joinWaitlist)

export default router
