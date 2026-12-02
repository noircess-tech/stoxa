import { after, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../src/config/database.js'
import { recordBillingEvent, billingHistory } from '../../src/modules/subscriptions/billing-history.service.js'
const ids = []
after(async () => {
  await prisma.billingEvent.deleteMany({ where: { organisationId: { in: ids } } })
  await prisma.organisation.deleteMany({ where: { id: { in: ids } } })
  await prisma.$disconnect()
})
it('persists a duplicate-safe tenant-scoped billing timeline and pending outbox', async () => {
  for (let i = 0; i < 2; i++) {
    const org = await prisma.organisation.create({ data: {
      name: `History ${randomUUID()}`, type: 'COMPANY', industry: 'Retail',
      countryCode: 'KE', businessEmail: 'billing@example.com', businessPhone: '+254700000000',
    } })
    ids.push(org.id)
  }
  const data = { key: randomUUID(), organisationId: ids[0], type: 'TRIAL_ACTIVATED', payload: { paymentId: 'verified-payment' } }
  const first = await prisma.$transaction(tx => recordBillingEvent(tx, data))
  const replay = await prisma.$transaction(tx => recordBillingEvent(tx, data))
  assert.equal(first.id, replay.id)
  assert.equal(first.deliveryStatus, 'PENDING')
  const history = await billingHistory(ids[0])
  assert.equal(history.events.length, 1)
  assert.equal(history.refundStatus, null)
  assert.deepEqual(history.refunds, [])
  assert.equal((await billingHistory(ids[1])).events.length, 0)
  assert.equal('deliveryStatus' in history.events[0], false)
})
