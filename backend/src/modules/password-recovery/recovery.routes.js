import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './recovery.controller.js'

const router = Router()

/**
 * Per-IP limits. There is no session at any point in this flow, so IP is the
 * only thing available to key on.
 *
 * The request limiter is deliberately stricter than signup's: this endpoint
 * sends mail to an address chosen by the caller, so it is the one an attacker
 * would use to flood someone's inbox.
 */
const requestLimiter = createRateLimiter({ scope: 'password-recovery:requestLimiter',
  windowMs: 60 * 60 * 1000,
  max: 5,
  code: 'RESET_RATE_LIMITED',
  message: 'Too many reset requests. Wait before trying again.',
})

const resendLimiter = createRateLimiter({ scope: 'password-recovery:resendLimiter',
  windowMs: 15 * 60 * 1000,
  max: 5,
  code: 'RESET_RATE_LIMITED',
  message: 'Too many reset requests. Wait before trying again.',
})

// The wall in front of a 10^6 code space, matching email verification.
const verifyLimiter = createRateLimiter({ scope: 'password-recovery:verifyLimiter',
  windowMs: 15 * 60 * 1000,
  max: 20,
  code: 'RESET_RATE_LIMITED',
  message: 'Too many attempts. Wait a moment before trying again.',
})

router.post('/request', requestLimiter, controller.request)
router.post('/resend', resendLimiter, controller.resend)
router.post('/verify', verifyLimiter, controller.verify)
router.post('/complete', verifyLimiter, controller.complete)

export default router
