import { prisma } from '../../config/database.js'

// Unique source keys make transaction retries and webhook replay harmless.
export function recordBillingEvent(tx, { key, organisationId, type, payload = {} }) {
  return tx.billingEvent.upsert({ where: { key }, update: {},
    create: { key, organisationId, type, payload } })
}

export async function billingHistory(organisationId) {
  const [events, payments] = await Promise.all([
    prisma.billingEvent.findMany({ where: { organisationId }, orderBy: { at: 'desc' }, take: 100,
      select: { id: true, type: true, at: true, payload: true } }),
    prisma.paymentAttempt.findMany({ where: { subscription: { organisationId } },
      orderBy: { createdAt: 'desc' }, take: 100,
      select: { id: true, method: true, status: true, amountMinor: true, currency: true,
        providerReference: true, createdAt: true, confirmedAt: true, arrangement: true } }),
  ])
  // Authorization codes, consent records, phone and temporary bank details never leave here.
  return { events, payments, refunds: [], refundStatus: null }
}
