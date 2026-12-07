import { randomUUID } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { conflict, notFound } from '../../utils/AppError.js'
import { addBillingPeriod } from '../payments/billing-period.js'
import { recordBillingEvent } from './billing-history.service.js'
import { decryptAuthorization } from './billing-authorization.js'
import * as provider from '../../integrations/card-payments/card.client.js'
import { bankTransferMaterial } from '../payments/provider-contract.js'
import { renewalAmountMinor } from './renewal-pricing.js'

export const lockBilling = (tx, id) => tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${id}, 0))::text`
export async function createRenewalInvoice(organisationId, now = new Date(), { manual = false } = {}) {
  return prisma.$transaction(async tx => {
    await lockBilling(tx, organisationId)
    const sub = await tx.subscription.findUnique({ where: { organisationId } })
    if (!sub) throw notFound('SUBSCRIPTION_NOT_FOUND', 'No subscription found.')
    if (sub.arrangement === 'COMPLIMENTARY' || sub.status === 'CANCELLED' || (!manual && sub.renewalCancelledAt) || sub.trialCancelledAt ||
        !['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'].includes(sub.status)) throw conflict('RENEWAL_UNAVAILABLE', 'This subscription is not renewable.')
    const end = sub.arrangement === 'ENTERPRISE_TRIAL' ? sub.trialEndsAt : sub.currentPeriodEnd
    if (!end || end.getTime() > now.getTime() + 30 * 86400000 || !Number.isSafeInteger(sub.recurringAmountMinor) || sub.recurringAmountMinor <= 0) {
      throw conflict('RENEWAL_NOT_DUE', 'A confirmed recurring price and billing date are required.')
    }
    // One payable period only, even after years of lapse. Never silently invoice missed periods.
    const periodStart = new Date(Math.max(end.getTime(), now.getTime()))
    const invoiceKey = `${sub.id}:${end.toISOString()}`
    const existing = await tx.billingInvoice.findUnique({ where: { key: invoiceKey } })
    if (existing) {
      if (manual && existing.status === 'VOID') {
        const unresolved = await tx.billingCollection.findFirst({ where: { invoiceId: existing.id, status: { in: ['PENDING', 'PAID'] } } })
        if (unresolved) throw conflict('PAYMENT_REVIEW_REQUIRED', 'Resolve the prior payment before reopening this invoice.')
        return tx.billingInvoice.update({ where: { id: existing.id }, data: { status: 'OPEN' } })
      }
      return existing
    }
    const amountMinor = await renewalAmountMinor(tx, sub)
    const invoice = await tx.billingInvoice.create({ data: { key: invoiceKey, organisationId, subscriptionId: sub.id,
      purpose: sub.arrangement === 'ENTERPRISE_TRIAL' ? 'TRIAL_CONVERSION' : 'RENEWAL',
      amountMinor, currency: 'KES', periodStart,
      periodEnd: addBillingPeriod(periodStart, sub.billingCycle), dueAt: end } })
    await recordBillingEvent(tx, { key: `invoice:${invoice.id}`, organisationId, type: 'BILLING_UPCOMING',
      payload: { invoiceId: invoice.id, amountMinor: invoice.amountMinor, currency: 'KES', dueAt: end.toISOString() } })
    return invoice
  })
}

function publicCollection(row) {
  return { id: row.id, invoiceId: row.invoiceId, method: row.method, status: row.status, material: row.material }
}
export async function startInvoicePayment(organisationId, accountEmail, invoiceId, input, { automatic = false } = {}) {
  if (!input || !/^[\w-]{1,128}$/.test(input.idempotencyKey ?? '')) throw conflict('INVALID_REQUEST', 'A request key is required.')
  const { quoteMethods } = await import('../payments/payment.service.js')
  const reserved = await prisma.$transaction(async tx => {
    await lockBilling(tx, organisationId)
    const invoice = await tx.billingInvoice.findFirst({ where: { id: invoiceId, organisationId } })
    if (!invoice) throw notFound('INVOICE_NOT_FOUND', 'Invoice not found.')
    const key = `${organisationId}:${input.idempotencyKey}`
    const replay = await tx.billingCollection.findUnique({ where: { key } })
    if (replay) {
      if (replay.invoiceId !== invoiceId || replay.method !== input.method) throw conflict('IDEMPOTENCY_CONFLICT', 'Use a different request key.')
      return { collection: replay, invoice, replay: true }
    }
    const sub = await tx.subscription.findUnique({ where: { id: invoice.subscriptionId } })
    if (!automatic && input.expectedAmountMinor !== invoice.amountMinor) throw conflict('PRICE_CONFIRMATION_REQUIRED', 'Confirm the invoice amount before paying.')
    if (invoice.status !== 'OPEN' || !['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'].includes(sub?.status) || (automatic && sub?.renewalCancelledAt) || sub?.trialCancelledAt || sub?.arrangement === 'COMPLIMENTARY') {
      throw conflict('INVOICE_NOT_PAYABLE', 'This invoice is not payable.')
    }
    if (!quoteMethods(invoice.amountMinor).some(m => m.method === input.method && m.available)) throw conflict('PAYMENT_METHOD_UNAVAILABLE', 'This method is not available for this amount.')
    if (input.method === 'MPESA' && !/^\+?254[17]\d{8}$/.test(input.phoneNumber ?? '')) throw conflict('INVALID_PHONE', 'Enter a Kenyan mobile number.')
    if (input.method === 'MPESA_TILL' && !/^\d{5,10}$/.test(input.tillNumber ?? '')) throw conflict('INVALID_TILL', 'Enter a valid business Till.')
    if (await tx.billingCollection.findFirst({ where: { invoiceId, status: 'PENDING' } })) throw conflict('PAYMENT_IN_PROGRESS', 'Check the existing payment before trying again.')
    let authorization = null
    if (automatic) {
      authorization = await tx.billingAuthorization.findUnique({ where: { organisationId } })
      if (process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED !== 'true' || input.method !== 'CARD' ||
          invoice.dueAt > new Date() || !authorization || authorization.revokedAt || !authorization.termsVersion) {
        throw conflict('AUTOMATIC_COLLECTION_DISABLED', 'Automatic collection is not authorized.')
      }
      decryptAuthorization(authorization.encryptedCode)
    }
    const collection = await tx.billingCollection.create({ data: { invoiceId, organisationId, key,
      method: input.method, automatic, reference: `stoxa-bill-${randomUUID()}` } })
    return { collection, invoice, authorization }
  })
  if (reserved.replay) return publicCollection(reserved.collection)
  const { collection, invoice, authorization } = reserved
  const metadata = { organisationId, invoiceId, collectionId: collection.id, purpose: invoice.purpose }
  const request = { email: accountEmail, amountMinor: invoice.amountMinor, currency: 'KES', reference: collection.reference, metadata }
  // Reservation is committed BEFORE the provider call. A timeout must never cause a second debit.
  try {
    let material = null
    if (automatic) {
      await prisma.$transaction(async tx => {
        await lockBilling(tx, organisationId)
        const sub = await tx.subscription.findUnique({ where: { organisationId } })
        const auth = await tx.billingAuthorization.findUnique({ where: { organisationId } })
        if (!sub || !['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'].includes(sub.status) || sub.renewalCancelledAt || sub.trialCancelledAt || sub.status === 'CANCELLED' || !auth || auth.revokedAt ||
            auth.sourcePaymentId !== authorization.sourcePaymentId || process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED !== 'true') {
          throw conflict('AUTOMATIC_COLLECTION_DISABLED', 'Automatic collection is no longer authorized.')
        }
        // Serialize opt-out against dispatch, not merely against reservation.
        await provider.chargeAuthorization({ ...request, email: auth.email, authorizationCode: decryptAuthorization(auth.encryptedCode) })
      }, { timeout: 25000 })
    } else if (input.method === 'CARD') {
      const data = await provider.initializeTransaction({ ...request, channels: ['card'],
        callbackUrl: `${process.env.FRONTEND_BASE_URL ?? 'https://stoxa.vercel.app'}/organisation/${organisationId}` })
      if (data?.reference !== collection.reference || !data.access_code || !data.authorization_url) throw conflict('PROVIDER_RESPONSE_INVALID', 'Check payment status before retrying.')
      material = { accessCode: data.access_code, checkoutUrl: data.authorization_url }
    } else if (input.method === 'PESALINK') {
      material = bankTransferMaterial(await provider.chargeBankTransfer(request), collection.reference)
      material = JSON.parse(JSON.stringify(material))
    } else {
      await provider.chargeMobileMoney({ ...request, phone: input.method === 'MPESA' ? input.phoneNumber : undefined,
        tillNumber: input.method === 'MPESA_TILL' ? input.tillNumber : undefined })
    }
    await prisma.billingCollection.update({ where: { id: collection.id }, data: { material } })
    if (automatic) await reconcileInvoiceReference(collection.reference)
  } catch {
    // Provider may have accepted the debit. Only authoritative verification permits a retry.
    await recordBillingEvent(prisma, { key: `uncertain:${collection.id}`, organisationId, type: 'BILLING_CHECK_REQUIRED', payload: { invoiceId, collectionId: collection.id } })
  }
  return publicCollection(await prisma.billingCollection.findUnique({ where: { id: collection.id } }))
}

export function assertInvoiceSettlement(invoice, collection, data) {
  const channel = { CARD: 'card', MPESA: 'mobile_money', MPESA_TILL: 'mobile_money', PESALINK: 'bank_transfer' }[collection.method]
  if (data?.status !== 'success' || data.reference !== collection.reference || data.currency !== 'KES' ||
      Number(data.amount) !== invoice.amountMinor || !Number.isSafeInteger(Number(data.amount)) || data.channel !== channel ||
      data.metadata?.organisationId !== invoice.organisationId || data.metadata?.invoiceId !== invoice.id ||
      data.metadata?.collectionId !== collection.id || data.metadata?.purpose !== invoice.purpose || !Number.isFinite(Date.parse(data.paid_at))) {
    throw conflict('PAYMENT_VERIFICATION_MISMATCH', 'Payment evidence requires support review. Do not pay again.')
  }
}
export async function reconcileInvoiceReference(reference) {
  const collection = await prisma.billingCollection.findUnique({ where: { reference } })
  if (!collection) return false
  const invoice = await prisma.billingInvoice.findUnique({ where: { id: collection.invoiceId } })
  const data = await provider.verifyTransaction(reference)
  if (data?.status !== 'success') {
    if (['failed', 'reversed'].includes(data?.status) && data.reference === reference) {
      await prisma.billingCollection.updateMany({ where: { id: collection.id, status: 'PENDING' }, data: { status: 'FAILED' } })
      await recordBillingEvent(prisma, { key: `failed:${collection.id}`, organisationId: invoice.organisationId,
        type: 'BILLING_FAILED', payload: { invoiceId: invoice.id, collectionId: collection.id } })
    }
    return true
  }
  assertInvoiceSettlement(invoice, collection, data)
  await prisma.$transaction(async tx => {
    await lockBilling(tx, invoice.organisationId)
    const current = await tx.billingInvoice.findUnique({ where: { id: invoice.id } })
    if ((await tx.billingCollection.findUnique({ where: { id: collection.id } })).status === 'PAID') return
    await tx.billingCollection.update({ where: { id: collection.id }, data: { status: 'PAID', settledAt: new Date(data.paid_at) } })
    const sub = await tx.subscription.findUnique({ where: { id: invoice.subscriptionId } })
    const owner = await tx.organisationMembership.findFirst({ where: { organisationId: invoice.organisationId, role: 'OWNER', status: 'ACTIVE', account: { emailVerifiedAt: { not: null }, status: 'ACTIVE' } } })
    // Record the money even if cancellation, complimentary approval or a second settlement raced it.
    const grant = current.status === 'OPEN' && sub && ['ACTIVE', 'ACTIVE_TRIAL', 'EXPIRED'].includes(sub.status) && !sub.trialCancelledAt &&
      (!sub.renewalCancelledAt || !collection.automatic && collection.createdAt >= sub.renewalCancelledAt) && sub.arrangement !== 'COMPLIMENTARY' && owner &&
      (!sub.currentPeriodEnd || sub.currentPeriodEnd <= invoice.periodStart)
    if (grant) {
      await tx.billingInvoice.update({ where: { id: invoice.id }, data: { status: 'PAID', paidAt: new Date(data.paid_at) } })
      const periodStart = new Date(Math.max(invoice.periodStart.getTime(), Date.parse(data.paid_at)))
      const periodEnd = addBillingPeriod(periodStart, sub.billingCycle)
      await tx.subscription.update({ where: { id: sub.id }, data: { status: 'ACTIVE', arrangement: 'PAID', currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd } })
      await tx.onboardingProgress.update({ where: { organisationId: invoice.organisationId }, data: { nextStep: 'COMPLETE', completedAt: new Date() } })
    }
    await recordBillingEvent(tx, { key: `settlement:${collection.id}`, organisationId: invoice.organisationId,
      type: grant ? (invoice.purpose === 'TRIAL_CONVERSION' ? 'TRIAL_CONVERTED' : 'PAYMENT_CONFIRMED') : 'PAYMENT_REVIEW_REQUIRED',
      payload: { invoiceId: invoice.id, collectionId: collection.id, amountMinor: invoice.amountMinor, currency: 'KES' } })
  })
  return true
}

export async function invoiceStatus(organisationId, collectionId) {
  const row = await prisma.billingCollection.findFirst({ where: { id: collectionId, organisationId } })
  if (!row) throw notFound('PAYMENT_NOT_FOUND', 'Payment not found.')
  if (row.status === 'PENDING') await reconcileInvoiceReference(row.reference)
  return publicCollection(await prisma.billingCollection.findUnique({ where: { id: row.id } }))
}
