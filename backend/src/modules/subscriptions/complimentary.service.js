import { prisma } from '../../config/database.js'
import { conflict, forbidden } from '../../utils/AppError.js'
import { lockBilling } from './billing-lifecycle.service.js'
import { recordBillingEvent } from './billing-history.service.js'

export async function assertBillingApprover(tx, accountId) {
  const role = await tx.platformRoleAssignment.findUnique({ where: { accountId }, include: { account: true } })
  if (!role || !['SUPER_ADMIN', 'PLATFORM_ADMIN'].includes(role.role) || !role.activatedAt || role.revokedAt || role.suspendedAt ||
      !role.account.emailVerifiedAt || role.account.status !== 'ACTIVE') throw forbidden('APPROVAL_REQUIRED', 'An active platform administrator must approve this action.')
}
export async function complimentaryAction(organisationId, accountId, input) {
  if (!['APPROVE', 'REVOKE'].includes(input?.action) || typeof input.reason !== 'string' || input.reason.trim().length < 10 || input.reason.length > 1000) {
    throw conflict('APPROVAL_DETAILS_REQUIRED', 'An action and meaningful reason are required.')
  }
  return prisma.$transaction(async tx => {
    await assertBillingApprover(tx, accountId)
    await lockBilling(tx, organisationId)
    const sub = await tx.subscription.findUnique({ where: { organisationId } })
    if (!sub) throw conflict('SUBSCRIPTION_REQUIRED', 'Save a subscription selection before approving access.')
    const now = new Date()
    const prior = await tx.complimentaryGrant.findUnique({ where: { organisationId } })
    if (input.action === 'REVOKE') {
      if (!prior) throw conflict('GRANT_NOT_FOUND', 'No complimentary grant exists.')
      if (!prior.revokedAt) {
        await tx.complimentaryGrant.update({ where: { organisationId }, data: { revokedAt: now } })
        if (sub.arrangement === 'COMPLIMENTARY') await tx.subscription.update({ where: { id: sub.id }, data: { status: 'CANCELLED' } })
        await tx.auditEvent.create({ data: { actorAccountId: accountId, organisationId, portal: 'PLATFORM', action: 'COMPLIMENTARY_REVOKED' } })
        await recordBillingEvent(tx, { key: `complimentary-revoke:${organisationId}:${prior.approvedAt.toISOString()}`, organisationId,
          type: 'COMPLIMENTARY_REVOKED', payload: { approver: accountId, reason: input.reason.trim() } })
      }
      return { status: 'REVOKED' }
    }
    const expiresAt = new Date(input.expiresAt)
    if (!Number.isFinite(expiresAt.getTime()) || expiresAt <= now || !['STARTER', 'GROWTH', 'BUSINESS', 'ENTERPRISE'].includes(input.planCode)) throw conflict('APPROVAL_DETAILS_REQUIRED', 'A plan and future expiry are required.')
    const plan = await tx.subscriptionPlan.findUnique({ where: { code: input.planCode } })
    // Reuse only a server-confirmed selection, never client-supplied modules/capacity.
    if (!plan || plan.id !== sub.planId) throw conflict('PLAN_MISMATCH', 'Approve the saved plan explicitly.')
    const owner = await tx.organisationMembership.findFirst({ where: { organisationId, role: 'OWNER', status: 'ACTIVE', account: { status: 'ACTIVE', emailVerifiedAt: { not: null } } } })
    if (!owner) throw conflict('OWNER_REQUIRED', 'An active verified owner is required.')
    if (prior && !prior.revokedAt) {
      if (prior.planId !== plan.id || prior.expiresAt.getTime() !== expiresAt.getTime() || prior.reason !== input.reason.trim()) throw conflict('GRANT_EXISTS', 'Revoke the existing grant before changing it.')
      return { status: 'ACTIVE' }
    }
    if (['ACTIVE', 'ACTIVE_TRIAL'].includes(sub.status) && sub.arrangement !== 'COMPLIMENTARY') throw conflict('SUBSCRIPTION_LOCKED', 'Do not replace a running paid subscription or trial.')
    if (await tx.paymentAttempt.findFirst({ where: { subscriptionId: sub.id, OR: [
      { status: 'PENDING' }, { status: 'CONFIRMED', id: { notIn: [sub.activationPaymentId, sub.verificationPaymentId].filter(Boolean) } },
    ] } }) || await tx.billingCollection.findFirst({ where: { organisationId, status: 'PENDING' } })) throw conflict('PAYMENT_REVIEW_REQUIRED', 'Resolve existing payments before exempting this organisation.')
    let effectiveEntitlements = sub.effectiveEntitlements
    if (sub.configurationVersion) {
      const configuration = await tx.subscriptionConfiguration.findUnique({ where: { organisationId } })
      if (!configuration?.acceptedAt || configuration.draft?.planCode !== input.planCode || !configuration.quote?.breakdown) {
        throw conflict('CONFIGURATION_REQUIRED', 'Confirm the approved configuration before complimentary activation.')
      }
      effectiveEntitlements = { moduleCodes: configuration.quote.breakdown.moduleCodes, capacity: configuration.quote.breakdown.capacity }
    }
    const data = { approvedByAccountId: accountId, reason: input.reason.trim(), planId: plan.id, approvedAt: now, expiresAt, revokedAt: null }
    await tx.complimentaryGrant.upsert({ where: { organisationId }, create: { organisationId, ...data }, update: data })
    await tx.subscription.update({ where: { id: sub.id }, data: { arrangement: 'COMPLIMENTARY', status: 'ACTIVE', currentPeriodStart: now, currentPeriodEnd: expiresAt,
      effectiveEntitlements, recurringAmountMinor: 0, renewalCancelledAt: now } })
    await tx.billingAuthorization.updateMany({ where: { organisationId }, data: { revokedAt: now } })
    await tx.billingInvoice.updateMany({ where: { organisationId, status: 'OPEN' }, data: { status: 'VOID' } })
    await tx.onboardingProgress.update({ where: { organisationId }, data: { nextStep: 'COMPLETE', completedAt: now } })
    await recordBillingEvent(tx, { key: `complimentary:${organisationId}:${now.toISOString()}`, organisationId, type: 'COMPLIMENTARY_ACTIVATED',
      payload: { approver: accountId, reason: data.reason, planCode: plan.code, expiresAt: expiresAt.toISOString() } })
    await tx.auditEvent.create({ data: { actorAccountId: accountId, organisationId, portal: 'PLATFORM', action: 'COMPLIMENTARY_APPROVED' } })
    return { status: 'ACTIVE' }
  })
}
