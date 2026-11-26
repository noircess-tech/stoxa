import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './auth.controller.js'

const router = Router()

// Three limiters, all keyed by IP because no account exists yet at signup:
//  - signup:  slow down account-creation floods
//  - resend:  stop a single client re-mailing an address in a loop
//  - verify:  the brute-force wall in front of a 10^6 code space
const signupLimiter = createRateLimiter({ windowMs: 60 * 60 * 1000, max: 10 })
const resendLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 5 })
const verifyLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  code: 'VERIFY_RATE_LIMITED',
  message: 'Too many attempts. Wait a moment before trying again.',
})

router.post('/organisation/signup', signupLimiter, controller.signup)
router.post('/organisation/email-verification/resend', resendLimiter, controller.resend)
router.post('/organisation/email-verification/verify', verifyLimiter, controller.verify)

export default router
