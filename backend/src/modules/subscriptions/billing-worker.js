import { randomUUID } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { recordBillingEvent } from './billing-history.service.js'
import { createRenewalInvoice, startInvoicePayment, reconcileInvoiceReference } from './billing-lifecycle.service.js'
import { renewalAmountMinor } from './renewal-pricing.js'
import { enterpriseTrialTermsVersion } from '../../../../shared/onboarding/trial.mjs'

// Invoke from the authenticated scheduler route. Flags default OFF; no implicit live collection.
export async function runBillingSchedule(now = new Date()) {
  const subscriptions = await prisma.subscription.findMany({ where: { status: { in: ['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'] } },
    orderBy: { id: 'asc' }, take: 500 })
  for (const sub of subscriptions) {
    const end = sub.arrangement === 'ENTERPRISE_TRIAL' ? sub.trialEndsAt : sub.currentPeriodEnd
    if (!end || sub.renewalCancelledAt || sub.trialCancelledAt || sub.arrangement === 'COMPLIMENTARY') continue
    const days = Math.ceil((end - now) / 86400000)
    let upcomingAmountMinor
    try { upcomingAmountMinor = await renewalAmountMinor(prisma, sub) }
    catch (error) {
      if (error.code !== 'RENEWAL_PRICE_REVIEW_REQUIRED') throw error
      await recordBillingEvent(prisma, { key: `review:${sub.id}:${end.toISOString()}`, organisationId: sub.organisationId,
        type: 'BILLING_CHECK_REQUIRED', payload: { reason: 'RENEWAL_PRICE_REVIEW_REQUIRED' } })
      continue
    }
    // A one-month trial can be shorter than 30 days, so a 30-day warning would
    // appear on activation. Older trials retain their original notice cadence.
    const suppressInitialTrialNotice = sub.arrangement === 'ENTERPRISE_TRIAL' &&
      sub.trialTermsVersion === enterpriseTrialTermsVersion && days > 7
    if (days <= 30 && days > 0 && !suppressInitialTrialNotice) {
      const threshold = days <= 1 ? 1 : days <= 7 ? 7 : 30
      await recordBillingEvent(prisma, { key: `reminder:${sub.id}:${end.toISOString()}:${threshold}`, organisationId: sub.organisationId,
        type: sub.arrangement === 'ENTERPRISE_TRIAL' ? `TRIAL_EXPIRY_${threshold}_${threshold === 1 ? 'DAY' : 'DAYS'}` : 'BILLING_UPCOMING',
        payload: { expiresAt: end.toISOString(), amountMinor: upcomingAmountMinor, currency: 'KES' } })
    }
    if (days <= 0) await recordBillingEvent(prisma, { key: `expired:${sub.id}:${end.toISOString()}`, organisationId: sub.organisationId,
      type: sub.arrangement === 'ENTERPRISE_TRIAL' ? 'TRIAL_EXPIRED' : 'SUBSCRIPTION_EXPIRED', payload: {} })
    if (days <= 30) {
      try { await createRenewalInvoice(sub.organisationId, now) }
      catch (error) { if (!['RENEWAL_UNAVAILABLE', 'RENEWAL_NOT_DUE', 'RENEWAL_PRICE_REVIEW_REQUIRED'].includes(error.code)) throw error }
    }
  }
  // Reconcile uncertain debits before considering any new attempt.
  const pending = await prisma.billingCollection.findMany({ where: { status: 'PENDING' }, orderBy: { createdAt: 'asc' }, take: 100 })
  for (const item of pending) {
    try { await reconcileInvoiceReference(item.reference) } catch { /* Pending is retained; never charge again on uncertainty. */ }
  }
  if (process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED !== 'true') return { automaticCollection: false }
  const invoices = await prisma.billingInvoice.findMany({ where: { status: 'OPEN', dueAt: { lte: now } }, orderBy: { dueAt: 'asc' }, take: 100 })
  for (const invoice of invoices) {
    const attempts = await prisma.billingCollection.findMany({ where: { invoiceId: invoice.id }, orderBy: { createdAt: 'desc' } })
    if (attempts.some(a => a.status !== 'FAILED') || attempts.length >= 3) continue
    const delay = [0, 86400000, 3 * 86400000][attempts.length]
    if (attempts[0] && attempts[0].createdAt.getTime() + delay > now.getTime()) continue
    try {
      await startInvoicePayment(invoice.organisationId, null, invoice.id,
        { method: 'CARD', idempotencyKey: `auto-${invoice.id}-${attempts.length}` }, { automatic: true })
    } catch (error) {
      if (!['AUTOMATIC_COLLECTION_DISABLED', 'PAYMENT_IN_PROGRESS', 'INVOICE_NOT_PAYABLE', 'PAYMENT_METHOD_UNAVAILABLE'].includes(error.code)) throw error
    }
  }
  return { automaticCollection: true }
}

// At-least-once delivery: provider idempotency key covers a crash after send but before acknowledgement.
export async function deliverBillingNotices(now = new Date(), transport = sendNotice) {
  if (process.env.BILLING_NOTICES_ENABLED !== 'true') return { enabled: false }
  let delivered = 0
  for (let i = 0; i < 100; i++) {
    const token = randomUUID()
    const rows = await prisma.$queryRaw`
      UPDATE "BillingEvent" SET "deliveryStatus"=${token}, "leaseUntil"=${new Date(now.getTime() + 120000)}
      WHERE "id" = (SELECT "id" FROM "BillingEvent"
        WHERE "deliveryStatus" <> 'SENT' AND "deliveryStatus" <> 'DEAD'
          AND ("nextAttemptAt" IS NULL OR "nextAttemptAt" <= ${now})
          AND ("leaseUntil" IS NULL OR "leaseUntil" <= ${now})
        ORDER BY "at" FOR UPDATE SKIP LOCKED LIMIT 1)
      RETURNING "id", "organisationId", "type", "payload", "deliveryAttempts", "at"`
    const event = rows[0]
    if (!event) break
    try {
      const owners = await prisma.organisationMembership.findMany({ where: { organisationId: event.organisationId, role: 'OWNER', status: 'ACTIVE', account: { emailVerifiedAt: { not: null }, status: 'ACTIVE' } }, select: { account: { select: { email: true } } } })
      if (!owners.length) throw new Error('No verified owner recipient')
      await transport(event, owners.map(row => row.account.email))
      await prisma.billingEvent.updateMany({ where: { id: event.id, deliveryStatus: token }, data: { deliveryStatus: 'SENT', leaseUntil: null, deliveryAttempts: { increment: 1 } } })
      delivered++
    } catch {
      const attempt = event.deliveryAttempts + 1
      await prisma.billingEvent.updateMany({ where: { id: event.id, deliveryStatus: token }, data: {
        deliveryStatus: attempt >= 8 ? 'DEAD' : 'PENDING', leaseUntil: null, deliveryAttempts: attempt,
        nextAttemptAt: new Date(now.getTime() + Math.min(86400000, 60000 * 2 ** attempt)) } })
    }
  }
  return { enabled: true, delivered }
}
async function sendNotice(event, recipients) {
  if (!process.env.RESEND_API_KEY || !process.env.RESEND_FROM) throw new Error('Email transport not configured')
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(15000),
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json', 'Idempotency-Key': `billing-${event.id}` },
    body: JSON.stringify({ from: process.env.RESEND_FROM, to: recipients,
      subject: 'STOXA subscription update', text: `Your organisation has a subscription update: ${event.type.replaceAll('_', ' ')}. Sign in to STOXA to review billing details. No refund is implied by this notice.` }) })
  if (!response.ok) throw new Error('Notice delivery failed')
}
