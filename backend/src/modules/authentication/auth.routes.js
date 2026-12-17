import { requestEmailChange, confirmEmailChange } from './email-change.js'
import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './auth.controller.js'
import sessionRoutes from '../sessions/session.routes.js'
import recoveryRoutes from '../password-recovery/recovery.routes.js'
import { readProfilePhoto, uploadProfilePhoto, removeProfilePhoto, parsePhotoUpload } from './profile-photo.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { authenticate, requireSessionKind } from '../../middleware/authenticate.js'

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
//  - by account, so email and username share a single quota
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
  key: (_request, response) => {
    const { input, account } = response.locals.signIn
    return account ? `account:${account.id}` : `identifier:${input.username ?? input.email}`
  },
})

router.post('/organisation/signup', signupLimiter, controller.signup)
router.post('/organisation/email-verification/resend', resendLimiter, controller.resend)
router.post('/organisation/email-verification/verify', verifyLimiter, controller.verify)

router.post(
  '/organisation/login',
  signInIpLimiter,
  controller.prepareSignIn,
  signInAccountLimiter,
  controller.signIn,
)

// Authenticated, but not CSRF-protected: it is a read, and it is the call the
// client makes when it has no CSRF token yet.
router.get('/organisation/session', authenticate, controller.session)
router.get('/organisation/memberships', authenticate, requireSessionKind('AUTHENTICATED'), controller.memberships)
router.post('/organisation/profile', authenticate, csrfProtection, controller.updateProfile)

router.post('/organisation/change-password', authenticate, csrfProtection, controller.changePassword)

const profilePhotoLimiter = createRateLimiter({
  scope: 'authentication:profile-photo', windowMs: 60000, max: 12,
  key: request => request.account.id,
})
router.get('/organisation/profile-photo', authenticate, requireSessionKind('AUTHENTICATED'), readProfilePhoto)
router.post('/organisation/profile-photo', authenticate, requireSessionKind('AUTHENTICATED'), csrfProtection, profilePhotoLimiter, parsePhotoUpload, uploadProfilePhoto)
router.post('/organisation/profile-photo/remove', authenticate, requireSessionKind('AUTHENTICATED'), csrfProtection, profilePhotoLimiter, removeProfilePhoto)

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


const emailChangeLimiter = createRateLimiter({scope:'account:email-change',windowMs:900000,max:10,key:req=>req.account.id})
router.post('/organisation/email-change/request',authenticate,requireSessionKind('AUTHENTICATED'),csrfProtection,emailChangeLimiter,requestEmailChange)
router.post('/organisation/email-change/confirm',authenticate,requireSessionKind('AUTHENTICATED'),csrfProtection,emailChangeLimiter,confirmEmailChange)

export default router
