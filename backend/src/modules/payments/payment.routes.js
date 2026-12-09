import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { rejectSandboxBilling, requireOrganisation, requireRole } from '../../middleware/requireOrganisation.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './payment.controller.js'

const router = Router({ mergeParams: true })

/**
 * Starting a payment opens a charge at the provider, so it is limited per
 * organisation. A retry after a dropped response reuses its idempotency key and
 * is served from the stored attempt, so this limit only bites on genuine new
 * attempts.
 */
const startLimiter = createRateLimiter({ scope: 'payments:startLimiter',
  windowMs: 10 * 60 * 1000,
  max: 15,
  code: 'PAYMENT_RATE_LIMITED',
  message: 'Too many payment attempts. Wait a moment before trying again.',
  key: (request) => `payment:${request.params.organisationId ?? request.ip}`,
})

/*
 * The quote lives at /quote, not at '/', even though '/' would read better.
 * Express matches in declaration order, so a POST to '/' and a GET to
 * '/:paymentId' on the same prefix need the literal segment to be unambiguous —
 * otherwise a plan-less GET could be routed as a payment id lookup. An explicit
 * path removes the ambiguity rather than relying on ordering.
 */
router.get(
  '/quote',
  authenticate,
  requireOrganisation(),
  rejectSandboxBilling,
  controller.quote,
)

/**
 * Read-only, so no CSRF token: the status page polls this and is opened by a
 * redirect back from the provider, where no token is available yet.
 */
router.get(
  '/:paymentId',
  authenticate,
  requireOrganisation(),
  rejectSandboxBilling,
  controller.status,
)

/**
 * Starting a payment moves money, so it is OWNER-gated and CSRF-protected.
 * An ADMIN who can pay could commit the organisation to a charge it did not
 * approve.
 */
router.post(
  '/',
  authenticate,
  csrfProtection,
  requireOrganisation(),
  requireRole('OWNER'),
  startLimiter,
  controller.start,
)

/**
 * The OTP for a direct charge. Same protection as starting one: it authorises
 * money to move, so an ADMIN must not be able to supply it.
 */
router.post(
  '/:paymentId/otp',
  authenticate,
  csrfProtection,
  requireOrganisation(),
  requireRole('OWNER'),
  controller.submitOtp,
)

export default router
