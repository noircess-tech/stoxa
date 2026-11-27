import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { requireOrganisation } from '../../middleware/requireOrganisation.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './organisation.controller.js'

const router = Router()

// Registration happens once per account, so the limit can be tight.
const registerLimiter = createRateLimiter({
  windowMs: 60 * 60 * 1000,
  max: 10,
  code: 'ORGANISATION_RATE_LIMITED',
  message: 'Too many attempts. Wait a moment before trying again.',
})

router.post(
  '/',
  authenticate,
  csrfProtection,
  registerLimiter,
  controller.register,
)

// Read-only, but still tenant-scoped: requireOrganisation resolves the
// membership and refuses anything the caller does not belong to.
router.get(
  '/:organisationId/onboarding',
  authenticate,
  requireOrganisation(),
  controller.getOnboarding,
)

export default router
