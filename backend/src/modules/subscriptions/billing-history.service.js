import { prisma } from '../../config/database.js'

// Unique source keys make transaction retries and webhook replay harmless.
export function recordBillingEvent(tx, { key, organisationId, type, payload = {} }) {
  return tx.billingEvent.upsert({ where: { key }, update: {},
    create: { key, organisationId, type, payload } })
}

export async function billingHistory(organisationId) {
  const [events, payments, invoices, collections] = await Promise.all([
    prisma.billingEvent.findMany({ where: { organisationId }, orderBy: { at: 'desc' }, take: 100,
      select: { id: true, type: true, at: true, payload: true } }),
    prisma.paymentAttempt.findMany({ where: { subscription: { organisationId } },
      orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, method: true, status: true, amountMinor: true, currency: true,
        providerReference: true, createdAt: true, confirmedAt: true, arrangement: true } }),
    prisma.billingInvoice.findMany({ where: { organisationId }, orderBy: { createdAt: 'desc' }, take: 100 }),
    prisma.billingCollection.findMany({ where: { organisationId }, orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, invoiceId: true, method: true, status: true, material: true, createdAt: true } }),
  ])
  const { quoteMethods } = await import('../payments/payment.service.js')
  for (const invoice of invoices) invoice.methods = quoteMethods(invoice.amountMinor)
  // Authorization codes, consent records and payer phone numbers never leave here.
  // Temporary bank instructions are returned only through owner-scoped billing routes.
  return { events, payments, invoices, collections, refunds: [], refundStatus: null }
}
