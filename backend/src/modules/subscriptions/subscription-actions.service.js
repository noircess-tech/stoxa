import { recordBillingEvent } from './billing-history.service.js'
import { prisma } from '../../config/database.js'
import { AppError, conflict, notFound } from '../../utils/AppError.js'

export async function subscriptionAction(organisationId, accountId, body) {
  if (!body || !['CANCEL_TRIAL', 'CANCEL_RENEWAL'].includes(body.action) ||
      typeof body.idempotencyKey !== 'string' || !/^[\w-]{1,128}$/.test(body.idempotencyKey)) {
    throw new AppError('BILLING_ACTION_UNAVAILABLE', 'This billing action is not available.', 400)
  }
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organisationId}, 0))::text`
    const existing = await tx.subscriptionAction.findUnique({ where: { organisationId_idempotencyKey: {
      organisationId, idempotencyKey: body.idempotencyKey,
    } } })
    if (existing) {
      if (existing.action !== body.action) throw conflict('IDEMPOTENCY_CONFLICT', 'Use a new request key for a different action.')
      return existing.response
    }
    const subscription = await tx.subscription.findUnique({ where: { organisationId } })
    if (!subscription) throw notFound('SUBSCRIPTION_NOT_FOUND', 'No subscription was found.')
    if ((body.action === 'CANCEL_TRIAL' && (subscription.arrangement !== 'ENTERPRISE_TRIAL' || subscription.status !== 'ACTIVE_TRIAL')) ||
        (body.action === 'CANCEL_RENEWAL' && !['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'].includes(subscription.status))) {
      throw conflict('BILLING_ACTION_UNAVAILABLE', 'This action requires an eligible subscription.')
    }
    const now = new Date()
    await tx.subscription.update({ where: { organisationId }, data: body.action === 'CANCEL_TRIAL'
      ? { status: 'CANCELLED', trialCancelledAt: now, renewalCancelledAt: now }
      : { renewalCancelledAt: now } })
    await tx.billingAuthorization.updateMany({ where: { organisationId }, data: { revokedAt: now } })
    await tx.billingInvoice.updateMany({ where: { organisationId, status: 'OPEN' }, data: { status: 'VOID' } })
    await recordBillingEvent(tx, { key: `action:${organisationId}:${body.idempotencyKey}`, organisationId,
      type: body.action === 'CANCEL_TRIAL' ? 'TRIAL_CANCELLED' : 'RENEWAL_CANCELLED' })
    const response = { status: 'ACCEPTED' }
    await tx.subscriptionAction.create({ data: { organisationId, accountId, action: body.action,
      idempotencyKey: body.idempotencyKey, response } })
    await tx.auditEvent.create({ data: { organisationId, actorAccountId: accountId, portal: 'ORGANISATION', action: body.action } })
    return response
  })
}
