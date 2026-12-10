import { createRenewalInvoice, startInvoicePayment, invoiceStatus } from '../subscriptions/billing-lifecycle.service.js'
import { createEntitledResource, addEntitledMember } from '../subscriptions/entitlement.service.js'
import { billingHistory } from '../subscriptions/billing-history.service.js'
import { Router } from 'express'
import documentRoutes from '../storage/documents.routes.js'
import { authenticate } from '../../middleware/authenticate.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { rejectSandboxBilling, requireOrganisation, requireRole } from '../../middleware/requireOrganisation.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './organisation.controller.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { subscriptionAction } from '../subscriptions/subscription-actions.service.js'
import { getConfiguration, saveConfiguration } from '../subscriptions/configuration.service.js'
import paymentRoutes from '../payments/payment.routes.js'

const router = Router()

// Registration happens once per account, so the limit can be tight.
const registerLimiter = createRateLimiter({ scope: 'organisations:registerLimiter',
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

/**
 * The plan and billing cycle the client selected.
 *
 * POST, not PUT. The web client's request helper only attaches a JSON body and
 * the CSRF header on POST (see frontend/src/services/apiClient.js), so a PUT
 * here would arrive with no body and fail with a validation error that looks
 * like the client's fault. Nothing in the API uses PUT or PATCH yet, so rather
 * than change a shared helper that every existing request already depends on,
 * this route uses the verb the client can actually send.
 *
 * The operation is still idempotent — it is an upsert under the hood — so a
 * retry after a dropped response is safe.
 *
 * OWNER only. Choosing a plan commits the organisation to a purchase, so a
 * STAFF or VIEWER member must not be able to change it. Reading the selection
 * below stays open to any active member: knowing what the plan is costs the
 * organisation nothing.
 */
router.post(
  '/:organisationId/subscription',
  authenticate,
  csrfProtection,
  requireOrganisation(),
  requireRole('OWNER'),
  controller.setSubscription,
)

router.get(
  '/:organisationId/subscription',
  authenticate,
  requireOrganisation(),
  controller.getSubscription,
)

/**
 * Declared before the payments mount because Express matches in order and the
 * path is a literal segment under the same prefix.
 *
 * Answers rather than refuses: an ineligible organisation gets 200 with
 * `eligible: false` and a reason the checkout can show, because "you already had
 * a trial" is a valid answer to a question, not a failed request.
 */
router.get(
  '/:organisationId/subscription/trial',
  authenticate,
  requireOrganisation(),
  rejectSandboxBilling,
  controller.getTrialOffer,
)

/**
 * Payments are nested under the organisation because the client addresses them
 * that way (/api/organisations/:id/payments/...). Mounted here rather than in
 * app.js so the organisation in the path is resolved by the same
 * requireOrganisation the payment routes rely on — one definition of "does this
 * organisation belong to the caller", not two that can drift.
 */
router.get(
  '/:organisationId/workspace',
  authenticate,
  requireOrganisation(),
  controller.getWorkspace,
)

router.get(
  '/:organisationId/workspace/:resource',
  authenticate,
  requireOrganisation(),
  asyncHandler(async (request, response, next) => {
    if (request.session?.accessMode === 'ADMIN_PREVIEW' && ['work', 'spaces'].includes(request.params.resource)) {
      return response.json({ items: [] })
    }
    return next()
  }),
)

router.get('/:organisationId/subscription/configuration', authenticate, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (request, response) => response.json(await getConfiguration(request.organisation.id))))
router.post('/:organisationId/subscription/configuration', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (request, response) => response.json(await saveConfiguration(request.organisation.id, request.body))))

router.post('/:organisationId/subscription/actions', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (request, response) => response.json(await subscriptionAction(request.organisation.id, request.account.id, request.body))))

router.get('/:organisationId/subscription/billing', authenticate, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (req, res) => res.json(await billingHistory(req.organisation.id))))
router.post('/:organisationId/subscription/invoices', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (req, res) => res.json(await createRenewalInvoice(req.organisation.id, new Date(), { manual: true }))))
router.post('/:organisationId/subscription/invoices/:invoiceId/pay', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  startLimiterForBilling(), asyncHandler(async (req, res) => res.json(await startInvoicePayment(req.organisation.id, req.account.email, req.params.invoiceId, req.body))))
router.get('/:organisationId/subscription/collections/:collectionId', authenticate, requireOrganisation(), requireRole('OWNER'),
  createRateLimiter({ scope: 'billing:poll', windowMs: 60000, max: 20, code: 'BILLING_RATE_LIMITED', message: 'Wait before checking again.' }),
  asyncHandler(async (req, res) => res.json(await invoiceStatus(req.organisation.id, req.params.collectionId))))
router.post('/:organisationId/resources', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (req, res) => res.status(201).json(await createEntitledResource(req.organisation.id, req.body))))
router.post('/:organisationId/members', authenticate, csrfProtection, requireOrganisation(), requireRole('OWNER'),
  asyncHandler(async (req, res) => res.status(201).json(await addEntitledMember(req.organisation.id, req.body?.accountId))))
function startLimiterForBilling() {
  return createRateLimiter({ scope: 'billing:collection', windowMs: 60000, max: 5,
    code: 'BILLING_RATE_LIMITED', message: 'Wait before checking another payment.' })
}
router.use('/:organisationId/documents/:moduleCode', documentRoutes)
router.use('/:organisationId/payments', paymentRoutes)

export default router
