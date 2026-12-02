import { createHash } from 'node:crypto'
import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './auth.controller.js'
import sessionRoutes from '../sessions/session.routes.js'
import recoveryRoutes from '../password-recovery/recovery.routes.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { authenticate } from '../../middleware/authenticate.js'

const router = Router()

// The signup, resend and verify limiters are keyed by IP alone, because at that
// point in the flow there is no account to key on:
//  - signup:  slow down account-creation floods
//  - resend:  stop a single client re-mailing an address in a loop
//  - verify:  the brute-force wall in front of a 10^6 code space
// Login is the exception; see its two limiters below.
const signupLimiter = createRateLimiter({ scope: 'authentication:signupLimiter', windowMs: 60 * 60 * 1000, max: 10 })
const resendLimiter = createRateLimiter({ scope: 'authentication:resendLimiter', windowMs: 15 * 60 * 1000, max: 5 })
const verifyLimiter = createRateLimiter({ scope: 'authentication:verifyLimiter',
  windowMs: 15 * 60 * 1000,
  max: 20,
  code: 'VERIFY_RATE_LIMITED',
  message: 'Too many attempts. Wait a moment before trying again.',
})

// Login is the one endpoint where an attacker has a reason to guess repeatedly,
// so it is limited on TWO keys instead of one:
//  - by IP, to stop a single host spraying many accounts
//  - by email, to stop a botnet spraying one account from many hosts
// IP alone is not enough: a distributed attempt never trips it. Email alone is
// not enough either, or one user could lock themselves out on purpose.
// The email key is hashed so the limiter's memory never holds a plain address.
const signInIpLimiter = createRateLimiter({ scope: 'authentication:signInIpLimiter',
  windowMs: 15 * 60 * 1000,
  max: 20,
  code: 'SIGN_IN_RATE_LIMITED',
  message: 'Too many sign-in attempts. Wait a moment before trying again.',
})

const signInAccountLimiter = createRateLimiter({ scope: 'authentication:signInAccountLimiter',
  windowMs: 15 * 60 * 1000,
  max: 10,
  code: 'SIGN_IN_RATE_LIMITED',
  message: 'Too many sign-in attempts. Wait a moment before trying again.',
  key: (request) => {
    const email = typeof request.body?.email === 'string' ? request.body.email.trim().toLowerCase() : ''
    // Empty email falls back to the IP key so a malformed body still counts.
    if (email === '') return `ip:${request.ip}`
    return `email:${createHash('sha256').update(email).digest('base64')}`
  },
})

router.post('/organisation/signup', signupLimiter, controller.signup)
router.post('/organisation/email-verification/resend', resendLimiter, controller.resend)
router.post('/organisation/email-verification/verify', verifyLimiter, controller.verify)

router.post(
  '/organisation/login',
  signInIpLimiter,
  signInAccountLimiter,
  controller.signIn,
)

// Authenticated, but not CSRF-protected: it is a read, and it is the call the
// client makes when it has no CSRF token yet.
router.get('/organisation/session', authenticate, controller.session)
router.post('/organisation/profile', authenticate, csrfProtection, controller.updateProfile)

/**
 * Sign-out, session listing and renewal.
 *
 * Mounted under /organisation so the paths match what the client already calls
 * (/api/auth/organisation/logout and so on). The routes live in their own module
 * because they act on sessions as objects, not as part of the sign-in flow.
 */
router.use('/organisation', sessionRoutes)

/**
 * Password reset: /api/auth/organisation/password-reset/{request,resend,verify,complete}
 *
 * No session is involved at any step, which is why these sit on the auth router
 * rather than behind authenticate.
 */
router.use('/organisation/password-reset', recoveryRoutes)

export default router
