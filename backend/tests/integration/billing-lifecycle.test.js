import { it, after, before } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID, randomBytes } from 'node:crypto'
import request from 'supertest'
import { prisma } from '../../src/config/database.js'
import { env } from '../../src/config/env.js'
import { app } from '../../src/app.js'
import { createRenewalInvoice, startInvoicePayment, reconcileInvoiceReference, assertInvoiceSettlement } from '../../src/modules/subscriptions/billing-lifecycle.service.js'
import { encryptAuthorization, decryptAuthorization, saveVerifiedAuthorization } from '../../src/modules/subscriptions/billing-authorization.js'
import { complimentaryAction } from '../../src/modules/subscriptions/complimentary.service.js'
import { createEntitledResource, assertEntitlement, addEntitledMember } from '../../src/modules/subscriptions/entitlement.service.js'
import { subscriptionAction } from '../../src/modules/subscriptions/subscription-actions.service.js'
import { deliverBillingNotices, runBillingSchedule } from '../../src/modules/subscriptions/billing-worker.js'
import { enterpriseTrialTermsVersion } from '../../../shared/onboarding/trial.mjs'

const orgs = [], accounts = [], originalFetch = globalThis.fetch
let plan, admin
before(async () => {
  process.env.BILLING_AUTHORIZATION_KEY = Buffer.alloc(32, 7).toString('base64')
  env.paystackSecretKey = 'local-provider-fixture-not-a-key'
  plan = await prisma.subscriptionPlan.upsert({ where: { code: 'ENTERPRISE' }, update: {}, create: { code: 'ENTERPRISE', name: 'Enterprise', currency: 'KES', monthlyPriceMinor: 3999900, annualDiscountBps: 2000, includedUsers: 250, moduleCodes: ['FINANCE', 'WAREHOUSE', 'POINT_OF_SALE'] } })
  admin = await prisma.account.create({ data: { email: `${randomUUID()}@example.com`, emailVerifiedAt: new Date(), status: 'ACTIVE' } }); accounts.push(admin.id)
  await prisma.platformRoleAssignment.create({ data: { accountId: admin.id, role: 'PLATFORM_ADMIN', activatedAt: new Date() } })
})
after(async () => {
  globalThis.fetch = originalFetch
  await prisma.billingAuthorization.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.billingCollection.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.billingInvoice.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.complimentaryGrant.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.posRegister.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.billingEvent.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.subscriptionAction.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.paymentAttempt.deleteMany({ where: { subscription: { organisationId: { in: orgs } } } })
  await prisma.subscription.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.auditEvent.deleteMany({ where: { organisationId: { in: orgs } } })
  await prisma.organisation.deleteMany({ where: { id: { in: orgs } } })
  await prisma.platformRoleAssignment.deleteMany({ where: { accountId: { in: accounts } } })
  await prisma.account.deleteMany({ where: { id: { in: accounts } } })
  await prisma.$disconnect()
})
async function fixture(patch = {}) {
  const owner = await prisma.account.create({ data: { email: `${randomUUID()}@example.com`, emailVerifiedAt: new Date(), status: 'ACTIVE' } }); accounts.push(owner.id)
  const org = await prisma.organisation.create({ data: { name: randomUUID(), type: 'COMPANY', industry: 'Retail', countryCode: 'KE', businessEmail: owner.email, businessPhone: '+254700000000' } }); orgs.push(org.id)
  await prisma.organisationMembership.create({ data: { organisationId: org.id, accountId: owner.id, role: 'OWNER', status: 'ACTIVE' } })
  await prisma.onboardingProgress.create({ data: { organisationId: org.id, nextStep: 'COMPLETE' } })
  const sub = await prisma.subscription.create({ data: { organisationId: org.id, planId: plan.id, billingCycle: 'MONTHLY', status: 'ACTIVE', arrangement: 'PAID', recurringAmountMinor: 1234500,
    currentPeriodEnd: new Date(Date.now() - 1000), effectiveEntitlements: { moduleCodes: ['FINANCE', 'WAREHOUSE', 'POINT_OF_SALE'], capacity: { users: 2, branches: 1, warehouses: 1, registers: 1 } }, ...patch } })
  return { org, owner, sub }
}
function stub(callback) { globalThis.fetch = async (url, options) => ({ ok: true, status: 200, json: async () => ({ status: true, data: await callback(String(url), options) }) }) }
async function cardPayment(f) {
  const invoice = await createRenewalInvoice(f.org.id)
  stub(async (_url, options) => { const body = JSON.parse(options.body); return { reference: body.reference, access_code: 'access', authorization_url: 'https://checkout.paystack.com/local' } })
  const collection = await startInvoicePayment(f.org.id, f.owner.email, invoice.id, { expectedAmountMinor: invoice.amountMinor, method: 'CARD', idempotencyKey: randomUUID() })
  const raw = await prisma.billingCollection.findUnique({ where: { id: collection.id } })
  return { invoice, collection, raw }
}
function evidence(invoice, raw, patch = {}) { return { status: 'success', reference: raw.reference, amount: invoice.amountMinor, currency: 'KES', channel: 'card', paid_at: new Date().toISOString(),
  metadata: { organisationId: invoice.organisationId, invoiceId: invoice.id, collectionId: raw.id, purpose: invoice.purpose }, ...patch } }

it('freezes add-on-inclusive renewal price and replays the same period invoice', async () => {
  const f = await fixture(), first = await createRenewalInvoice(f.org.id)
  assert.equal(first.amountMinor, 1234500)
  assert.equal((await createRenewalInvoice(f.org.id)).id, first.id)
  assert.equal(await prisma.billingEvent.count({ where: { organisationId: f.org.id } }), 1)
})
it('removes old exclusive tax from a future invoice while retaining historical payments', async () => {
  const previousTaxFlag = process.env.SUBSCRIPTION_TAX_ENABLED
  delete process.env.SUBSCRIPTION_TAX_ENABLED
  try {
    const f = await fixture({ recurringAmountMinor: 116000, configurationVersion: '2026-12-expansion' })
    const attempt = await prisma.paymentAttempt.create({ data: { subscriptionId: f.sub.id,
      method: 'CARD', status: 'CONFIRMED', amountMinor: 116000, currency: 'KES', idempotencyKey: randomUUID(),
      configurationSnapshot: { breakdown: { subtotalMinor: 100000, taxMinor: 16000, totalMinor: 116000 } } } })
    await prisma.subscription.update({ where: { id: f.sub.id }, data: { activationPaymentId: attempt.id } })
    const historical = await prisma.billingInvoice.create({ data: { key: randomUUID(), organisationId: f.org.id,
      subscriptionId: f.sub.id, purpose: 'RENEWAL', status: 'PAID', amountMinor: 116000,
      periodStart: new Date('2026-09-01T00:00:00Z'), periodEnd: new Date('2026-10-01T00:00:00Z'),
      dueAt: new Date('2026-09-01T00:00:00Z'), paidAt: new Date('2026-09-01T00:00:00Z') } })
    const upcoming = await createRenewalInvoice(f.org.id)
    assert.equal(upcoming.amountMinor, 100000)
    assert.equal((await prisma.billingInvoice.findUnique({ where: { id: historical.id } })).amountMinor, 116000)
    assert.equal((await prisma.subscription.findUnique({ where: { id: f.sub.id } })).recurringAmountMinor, 116000)
  } finally {
    if (previousTaxFlag === undefined) delete process.env.SUBSCRIPTION_TAX_ENABLED
    else process.env.SUBSCRIPTION_TAX_ENABLED = previousTaxFlag
  }
})
it('uses the persisted expiry for an existing five-month trial conversion', async () => {
  const f = await fixture({ status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL',
    trialEndsAt: new Date('2027-04-30T09:00:00Z') })
  const invoice = await createRenewalInvoice(f.org.id, new Date('2027-04-10T09:00:00Z'))
  assert.equal(invoice.dueAt.toISOString(), '2027-04-30T09:00:00.000Z')
  assert.equal(invoice.purpose, 'TRIAL_CONVERSION')
})
it('blocks complimentary, cancelled, missing-price and too-early invoicing', async () => {
  for (const patch of [{ arrangement: 'COMPLIMENTARY' }, { status: 'CANCELLED' }, { recurringAmountMinor: null }, { renewalCancelledAt: new Date() }, { currentPeriodEnd: new Date(Date.now() + 40 * 86400000) }]) {
    const f = await fixture(patch); await assert.rejects(createRenewalInvoice(f.org.id))
  }
})
it('reserves collection before network and resumes without another provider request', async () => {
  const f = await fixture(), invoice = await createRenewalInvoice(f.org.id), input = { expectedAmountMinor: invoice.amountMinor, method: 'CARD', idempotencyKey: randomUUID() }
  let calls = 0
  stub(async () => { calls++; throw new Error('timeout after acceptance') })
  const first = await startInvoicePayment(f.org.id, f.owner.email, invoice.id, input)
  assert.equal(first.status, 'PENDING')
  assert.equal((await startInvoicePayment(f.org.id, f.owner.email, invoice.id, input)).id, first.id)
  assert.equal(calls, 1)
  await assert.rejects(startInvoicePayment(f.org.id, f.owner.email, invoice.id, { ...input, idempotencyKey: randomUUID() }), { code: 'PAYMENT_IN_PROGRESS' })
  const other = await fixture()
  await assert.rejects(startInvoicePayment(other.org.id, other.owner.email, invoice.id, input), { code: 'INVOICE_NOT_FOUND' })
})
it('rejects wrong amount, currency, channel, purpose, tenant and reference before settlement', async () => {
  const f = await fixture(), { invoice, raw } = await cardPayment(f), data = evidence(invoice, raw)
  for (const patch of [{ amount: 1 }, { currency: 'USD' }, { channel: 'bank_transfer' }, { reference: 'foreign' }, { metadata: { ...data.metadata, purpose: 'INITIAL' } }, { metadata: { ...data.metadata, organisationId: 'foreign' } }]) {
    assert.throws(() => assertInvoiceSettlement(invoice, raw, { ...data, ...patch }), { code: 'PAYMENT_VERIFICATION_MISMATCH' })
  }
})
it('settles once and extends once, preserving purchased modules and capacity', async () => {
  const f = await fixture(), { invoice, raw } = await cardPayment(f)
  stub(async () => evidence(invoice, raw))
  await reconcileInvoiceReference(raw.reference)
  const first = await prisma.subscription.findUnique({ where: { id: f.sub.id } })
  await reconcileInvoiceReference(raw.reference)
  const replay = await prisma.subscription.findUnique({ where: { id: f.sub.id } })
  assert.equal(first.currentPeriodEnd.getTime(), replay.currentPeriodEnd.getTime())
  assert.deepEqual(first.effectiveEntitlements, f.sub.effectiveEntitlements)
  assert.equal((await prisma.billingInvoice.findUnique({ where: { id: invoice.id } })).status, 'PAID')
})
it('late settlement after cancellation records money without reopening access', async () => {
  const f = await fixture(), { invoice, raw } = await cardPayment(f)
  await subscriptionAction(f.org.id, f.owner.id, { action: 'CANCEL_RENEWAL', idempotencyKey: randomUUID() })
  stub(async () => evidence(invoice, raw))
  await reconcileInvoiceReference(raw.reference)
  assert.equal((await prisma.billingCollection.findUnique({ where: { id: raw.id } })).status, 'PAID')
  assert.equal((await prisma.billingInvoice.findUnique({ where: { id: invoice.id } })).status, 'VOID')
  assert.equal((await prisma.subscription.findUnique({ where: { id: f.sub.id } })).currentPeriodEnd.getTime(), f.sub.currentPeriodEnd.getTime())
  assert.equal(await prisma.billingEvent.count({ where: { organisationId: f.org.id, type: 'PAYMENT_REVIEW_REQUIRED' } }), 1)
})
it('trial conversion is paid access, not a second trial', async () => {
  const f = await fixture({ status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL', trialEndsAt: new Date(Date.now() - 1000) })
  const { invoice, raw } = await cardPayment(f)
  assert.equal(invoice.purpose, 'TRIAL_CONVERSION')
  stub(async () => evidence(invoice, raw)); await reconcileInvoiceReference(raw.reference)
  const saved = await prisma.subscription.findUnique({ where: { id: f.sub.id } })
  assert.equal(saved.status, 'ACTIVE'); assert.equal(saved.arrangement, 'PAID')
})
it('encrypts authorization and fails on tampering or missing encryption key', () => {
  const encrypted = encryptAuthorization('authorization-fixture')
  assert.equal(encrypted.includes('authorization-fixture'), false)
  assert.equal(decryptAuthorization(encrypted), 'authorization-fixture')
  assert.throws(() => decryptAuthorization(encrypted.slice(0, -4) + 'AAAA'))
  const key = process.env.BILLING_AUTHORIZATION_KEY
  delete process.env.BILLING_AUTHORIZATION_KEY
  assert.throws(() => encryptAuthorization('anything'), { code: 'BILLING_KEY_UNAVAILABLE' })
  process.env.BILLING_AUTHORIZATION_KEY = key
})
it('automatic collection is off by default and never calls a provider without consent', async () => {
  const f = await fixture(), invoice = await createRenewalInvoice(f.org.id)
  let calls = 0; stub(async () => { calls++; return {} })
  delete process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED
  await assert.rejects(startInvoicePayment(f.org.id, f.owner.email, invoice.id, { expectedAmountMinor: invoice.amountMinor, method: 'CARD', idempotencyKey: randomUUID() }, { automatic: true }), { code: 'AUTOMATIC_COLLECTION_DISABLED' })
  process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED = 'true'
  await assert.rejects(startInvoicePayment(f.org.id, f.owner.email, invoice.id, { expectedAmountMinor: invoice.amountMinor, method: 'CARD', idempotencyKey: randomUUID() }, { automatic: true }), { code: 'AUTOMATIC_COLLECTION_DISABLED' })
  assert.equal(calls, 0)
  delete process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED
})
it('only a platform administrator can approve complimentary access; revoke immediately blocks mutations', async () => {
  const f = await fixture({ status: 'PENDING_PAYMENT' }), input = { action: 'APPROVE', planCode: 'ENTERPRISE', reason: 'Approved prelaunch organisation', expiresAt: new Date(Date.now() + 86400000).toISOString() }
  await assert.rejects(complimentaryAction(f.org.id, f.owner.id, input), { code: 'APPROVAL_REQUIRED' })
  await complimentaryAction(f.org.id, admin.id, input)
  await complimentaryAction(f.org.id, admin.id, input)
  assert.equal(await prisma.paymentAttempt.count({ where: { subscriptionId: f.sub.id } }), 0)
  assert.equal((await prisma.onboardingProgress.findUnique({ where: { organisationId: f.org.id } })).nextStep, 'COMPLETE')
  await complimentaryAction(f.org.id, admin.id, { action: 'REVOKE', reason: 'Prelaunch grant withdrawn' })
  await assert.rejects(createEntitledResource(f.org.id, { type: 'BRANCH', name: 'Blocked' }), { code: 'SUBSCRIPTION_ACCESS_REQUIRED' })
})
it('module and all resource capacities are enforced transactionally; expiry denies mutations', async () => {
  const f = await fixture({ currentPeriodEnd: new Date(Date.now() + 86400000) })
  for (const type of ['BRANCH', 'WAREHOUSE', 'REGISTER']) {
    await createEntitledResource(f.org.id, { type, name: type })
    await assert.rejects(createEntitledResource(f.org.id, { type, name: 'Too many' }), { code: 'CAPACITY_EXCEEDED' })
  }
  await assert.rejects(prisma.$transaction(tx => assertEntitlement(tx, f.org.id, { moduleCode: 'PROJECT' })), { code: 'MODULE_NOT_INCLUDED' })
  const member = await prisma.account.create({ data: { email: `${randomUUID()}@example.com`, emailVerifiedAt: new Date(), status: 'ACTIVE' } }); accounts.push(member.id)
  await addEntitledMember(f.org.id, member.id)
  await assert.rejects(addEntitledMember(f.org.id, admin.id), { code: 'CAPACITY_EXCEEDED' })
  await prisma.subscription.update({ where: { id: f.sub.id }, data: { status: 'EXPIRED' } })
  await assert.rejects(createEntitledResource(f.org.id, { type: 'BRANCH', name: 'Expired' }), { code: 'SUBSCRIPTION_ACCESS_REQUIRED' })
})
it('outbox retries delivery failures with backoff and deduplicates successful delivery', async () => {
  const f = await fixture(), event = await prisma.billingEvent.create({ data: { key: randomUUID(), organisationId: f.org.id, type: 'BILLING_UPCOMING', payload: {} } })
  // Isolate the worker test from timeline fixtures created above.
  await prisma.billingEvent.updateMany({ where: { id: { not: event.id } }, data: { deliveryStatus: 'SENT' } })
  process.env.BILLING_NOTICES_ENABLED = 'true'
  const now = new Date()
  await deliverBillingNotices(now, async () => { throw new Error('transport down') })
  let saved = await prisma.billingEvent.findUnique({ where: { id: event.id } })
  assert.equal(saved.deliveryAttempts, 1); assert.equal(saved.deliveryStatus, 'PENDING')
  let deliveries = 0
  await deliverBillingNotices(new Date(now.getTime() + 3600000), async () => { deliveries++ })
  await deliverBillingNotices(new Date(now.getTime() + 7200000), async () => { deliveries++ })
  assert.equal(deliveries, 1)
  saved = await prisma.billingEvent.findUnique({ where: { id: event.id } }); assert.equal(saved.deliveryStatus, 'SENT')
  delete process.env.BILLING_NOTICES_ENABLED
})
it('scheduler endpoint fails closed and owner endpoints require authentication', async () => {
  assert.equal((await request(app).post('/api/billing-operations/run').send({})).status, 401)
  assert.equal((await request(app).post('/api/organisations/foreign/subscription/invoices').send({})).status, 401)
  assert.equal((await request(app).post('/api/billing-operations/organisations/foreign/complimentary').send({})).status, 401)
})

async function authorize(f) {
  const acceptedAt = new Date().toISOString()
  const payment = await prisma.paymentAttempt.create({ data: { subscriptionId: f.sub.id, method: 'CARD', status: 'CONFIRMED', amountMinor: 5000, currency: 'KES', idempotencyKey: randomUUID(),
    providerReference: randomUUID(), arrangement: 'ENTERPRISE_TRIAL', confirmedAt: new Date(), consent: { accepted: true, termsVersion: 'agreed-terms', acceptedAt } } })
  const attempt = { ...payment, subscription: { organisationId: f.org.id } }
  await saveVerifiedAuthorization(attempt, { authorization: { reusable: true, authorization_code: 'local-authorization-fixture' }, customer: { email: f.owner.email } })
  return { payment, attempt }
}
it('collects a reusable card only with recorded consent and explicit enablement, then verifies independently', async () => {
  const f = await fixture()
  await authorize(f)
  const auth = await prisma.billingAuthorization.findUnique({ where: { organisationId: f.org.id } })
  assert.equal(auth.encryptedCode.includes('local-authorization-fixture'), false)
  const invoice = await createRenewalInvoice(f.org.id)
  let chargeBody, verified = 0
  stub(async (url, options) => {
    if (url.endsWith('/charge_authorization')) {
      chargeBody = JSON.parse(options.body)
      return { status: 'success' }
    }
    if (url.includes('/verify/')) {
      verified++
      return { status: 'success', reference: chargeBody.reference, amount: invoice.amountMinor, currency: 'KES', channel: 'card', paid_at: new Date().toISOString(), metadata: chargeBody.metadata }
    }
    throw new Error('Unexpected provider call')
  })
  process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED = 'true'
  const input = { method: 'CARD', idempotencyKey: randomUUID() }
  const first = await startInvoicePayment(f.org.id, null, invoice.id, input, { automatic: true })
  assert.equal(first.status, 'PAID')
  assert.equal(verified, 1)
  assert.equal(chargeBody.authorization_code, 'local-authorization-fixture')
  await startInvoicePayment(f.org.id, null, invoice.id, input, { automatic: true })
  assert.equal(verified, 1)
  delete process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED
})
it('cancellation revokes reusable authorization and replay cannot silently restore it', async () => {
  const f = await fixture()
  const { attempt } = await authorize(f)
  await subscriptionAction(f.org.id, f.owner.id, { action: 'CANCEL_RENEWAL', idempotencyKey: randomUUID() })
  await saveVerifiedAuthorization(attempt, { authorization: { reusable: true, authorization_code: 'local-authorization-fixture' }, customer: { email: f.owner.email } })
  assert.ok((await prisma.billingAuthorization.findUnique({ where: { organisationId: f.org.id } })).revokedAt)
})
it('never stores reusable authorization without explicit accepted terms', async () => {
  const f = await fixture()
  await saveVerifiedAuthorization({ method: 'CARD', subscription: { organisationId: f.org.id } }, {
    authorization: { reusable: true, authorization_code: 'local-authorization-fixture' }, customer: { email: f.owner.email },
  })
  assert.equal(await prisma.billingAuthorization.count({ where: { organisationId: f.org.id } }), 0)
})
it('schedules deduplicated trial reminders and invoices without automatically charging', async () => {
  const f = await fixture({ status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL', trialEndsAt: new Date(Date.now() + 6 * 86400000) })
  delete process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED
  stub(async () => { throw new Error('No collection authorized') })
  await runBillingSchedule(); await runBillingSchedule()
  assert.equal(await prisma.billingEvent.count({ where: { organisationId: f.org.id, type: 'TRIAL_EXPIRY_7_DAYS' } }), 1)
  assert.equal(await prisma.billingInvoice.count({ where: { organisationId: f.org.id } }), 1)
  assert.equal(await prisma.billingCollection.count({ where: { organisationId: f.org.id } }), 0)
})
it('does not send a 30-day notice as a one-month trial starts, but still creates its invoice', async () => {
  const f = await fixture({ status: 'ACTIVE_TRIAL', arrangement: 'ENTERPRISE_TRIAL',
    trialTermsVersion: enterpriseTrialTermsVersion, trialEndsAt: new Date(Date.now() + 28 * 86400000) })
  await runBillingSchedule()
  assert.equal(await prisma.billingEvent.count({ where: { organisationId: f.org.id, type: 'TRIAL_EXPIRY_30_DAYS' } }), 0)
  assert.equal(await prisma.billingInvoice.count({ where: { organisationId: f.org.id, purpose: 'TRIAL_CONVERSION' } }), 1)
})
it('prevents CSRF, non-owner billing reads and foreign-tenant resource mutation', async () => {
  const { hashToken } = await import('../../src/utils/tokens.js')
  const f = await fixture({ currentPeriodEnd: new Date(Date.now() + 86400000) })
  const token = randomBytes(32).toString('base64url')
  const session = await prisma.session.create({ data: { tokenHash: hashToken(token), portal: 'ORGANISATION', kind: 'AUTHENTICATED', accountId: f.owner.id, expiresAt: new Date(Date.now() + 60000) } })
  try {
    const cookie = `${env.sessionCookieName}=${token}`
    assert.equal((await request(app).post(`/api/organisations/${f.org.id}/subscription/invoices`).set('Cookie', cookie).send({})).status, 403)
    const other = await fixture()
    assert.equal((await request(app).post(`/api/organisations/${other.org.id}/resources`).set('Authorization', `Bearer ${token}`).send({ type: 'BRANCH', name: 'foreign' })).status, 403)
    await prisma.organisationMembership.update({ where: { organisationId_accountId: { organisationId: f.org.id, accountId: f.owner.id } }, data: { role: 'VIEWER' } })
    assert.equal((await request(app).get(`/api/organisations/${f.org.id}/subscription/billing`).set('Authorization', `Bearer ${token}`)).status, 403)
  } finally { await prisma.session.delete({ where: { id: session.id } }) }
})
it('annual renewal clamps leap day instead of silently extending into March', async () => {
  const { addBillingPeriod } = await import('../../src/modules/payments/billing-period.js')
  assert.equal(addBillingPeriod(new Date('2028-02-29T10:00:00Z'), 'ANNUAL').toISOString(), '2029-02-28T10:00:00.000Z')
})

it('signed duplicate renewal webhooks verify independently and never extend access twice', async () => {
  const { createHmac } = await import('node:crypto')
  const f = await fixture(), { invoice, raw } = await cardPayment(f)
  let verifies = 0
  stub(async () => { verifies++; return evidence(invoice, raw) })
  const payload = JSON.stringify({ event: 'charge.success', data: { reference: raw.reference } })
  const signature = createHmac('sha512', env.paystackSecretKey).update(payload).digest('hex')
  assert.equal((await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').set('x-paystack-signature', 'forged').send(payload)).status, 401)
  assert.equal(verifies, 0)
  for (let i = 0; i < 2; i++) assert.equal((await request(app).post('/api/payments/webhook').set('Content-Type', 'application/json').set('x-paystack-signature', signature).send(payload)).status, 200)
  assert.equal(verifies, 2)
  assert.equal(await prisma.billingEvent.count({ where: { key: `settlement:${raw.id}` } }), 1)
})
it('wallet and Till use direct provider-specific fields; PesaLink instructions are durable', async () => {
  const previous = [env.mpesaEnabled, env.mpesaTillEnabled, env.pesalinkEnabled]
  env.mpesaEnabled = true; env.mpesaTillEnabled = true; env.pesalinkEnabled = true
  try {
    for (const method of ['MPESA', 'MPESA_TILL', 'PESALINK']) {
      const f = await fixture(), invoice = await createRenewalInvoice(f.org.id)
      let sent
      stub(async (_url, options) => {
        sent = JSON.parse(options.body)
        return { reference: sent.reference, account_number: '123456', transaction_reference: 'bank-narration', bank: { name: 'Example' }, account_name: 'STOXA', account_expires_at: new Date(Date.now() + 25 * 60000).toISOString() }
      })
      const collection = await startInvoicePayment(f.org.id, f.owner.email, invoice.id, { method, expectedAmountMinor: invoice.amountMinor, idempotencyKey: randomUUID(), phoneNumber: '254712345678', tillNumber: '123456' })
      if (method === 'MPESA') assert.deepEqual(sent.mobile_money, { provider: 'mpesa', phone: '254712345678' })
      if (method === 'MPESA_TILL') assert.deepEqual(sent.mobile_money, { provider: 'mptill', account: '123456' })
      if (method === 'PESALINK') {
        assert.equal(collection.material.bankNarration, 'bank-narration')
        assert.equal((await prisma.billingCollection.findUnique({ where: { id: collection.id } })).material.bankAccountNumber, '123456')
      }
    }
  } finally { [env.mpesaEnabled, env.mpesaTillEnabled, env.pesalinkEnabled] = previous }
})
it('automatic retries require definitive failure, respect backoff and stop after three attempts', async () => {
  const f = await fixture()
  await authorize(f)
  const invoice = await createRenewalInvoice(f.org.id)
  let charges = 0
  stub(async (url) => {
    if (url.endsWith('/charge_authorization')) { charges++; return { status: 'failed' } }
    return { reference: decodeURIComponent(url.split('/').at(-1)), status: 'failed' }
  })
  process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED = 'true'
  try {
    await runBillingSchedule()
    assert.equal(charges, 1)
    await runBillingSchedule()
    assert.equal(charges, 1)
    await prisma.billingCollection.updateMany({ where: { invoiceId: invoice.id }, data: { createdAt: new Date(Date.now() - 5 * 86400000) } })
    await runBillingSchedule()
    assert.equal(charges, 2)
    await runBillingSchedule()
    assert.equal(charges, 2)
    await prisma.billingCollection.updateMany({ where: { invoiceId: invoice.id }, data: { createdAt: new Date(Date.now() - 5 * 86400000) } })
    await runBillingSchedule()
    assert.equal(charges, 3)
    await runBillingSchedule()
    assert.equal(charges, 3)
  } finally { delete process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED }
})

it('concurrent invoice creation, payment reservation and capacity mutations serialize on tenant locks', async () => {
  const f = await fixture()
  const invoices = await Promise.all([createRenewalInvoice(f.org.id), createRenewalInvoice(f.org.id)])
  assert.equal(invoices[0].id, invoices[1].id)
  let calls = 0
  stub(async (_url, options) => {
    calls++
    const sent = JSON.parse(options.body)
    return { reference: sent.reference, access_code: 'one-access', authorization_url: 'https://checkout.paystack.com/local' }
  })
  const input = { expectedAmountMinor: invoices[0].amountMinor, method: 'CARD', idempotencyKey: randomUUID() }
  const [one, two] = await Promise.all([
    startInvoicePayment(f.org.id, f.owner.email, invoices[0].id, input),
    startInvoicePayment(f.org.id, f.owner.email, invoices[0].id, input),
  ])
  assert.equal(one.id, two.id)
  assert.equal(calls, 1)
  const resource = await fixture({ currentPeriodEnd: new Date(Date.now() + 86400000) })
  const outcomes = await Promise.allSettled([
    createEntitledResource(resource.org.id, { type: 'BRANCH', name: 'One' }),
    createEntitledResource(resource.org.id, { type: 'BRANCH', name: 'Two' }),
  ])
  assert.equal(outcomes.filter(o => o.status === 'fulfilled').length, 1)
  assert.equal(outcomes.find(o => o.status === 'rejected').reason.code, 'CAPACITY_EXCEEDED')
})

it('explicit owner manual renewal after opting out never restores automatic consent', async () => {
  const f = await fixture()
  await authorize(f)
  const old = await createRenewalInvoice(f.org.id)
  await subscriptionAction(f.org.id, f.owner.id, { action: 'CANCEL_RENEWAL', idempotencyKey: randomUUID() })
  const invoice = await createRenewalInvoice(f.org.id, new Date(), { manual: true })
  assert.equal(invoice.id, old.id); assert.equal(invoice.status, 'OPEN')
  let sent
  stub(async (_url, options) => { sent = JSON.parse(options.body); return { reference: sent.reference, access_code: 'access', authorization_url: 'https://checkout.paystack.com/local' } })
  const collection = await startInvoicePayment(f.org.id, f.owner.email, invoice.id, { expectedAmountMinor: invoice.amountMinor, method: 'CARD', idempotencyKey: randomUUID() })
  const raw = await prisma.billingCollection.findUnique({ where: { id: collection.id } })
  stub(async () => evidence(invoice, raw))
  await reconcileInvoiceReference(raw.reference)
  assert.equal((await prisma.billingInvoice.findUnique({ where: { id: invoice.id } })).status, 'PAID')
  assert.ok((await prisma.billingAuthorization.findUnique({ where: { organisationId: f.org.id } })).revokedAt)
  assert.ok((await prisma.subscription.findUnique({ where: { id: f.sub.id } })).renewalCancelledAt)
})

it('returns a readable saved billing selection on first save and retry without workspace-only owner projection', async () => {
  const { setSubscription, getSubscription } = await import('../../src/modules/organisations/organisation.subscription.service.js')
  const f = await fixture({ status: 'PENDING_PAYMENT', currentPeriodEnd: null })
  const previous = process.env.ENTERPRISE_TRIAL_ENABLED
  process.env.ENTERPRISE_TRIAL_ENABLED = 'true'
  try {
    const { trialOffer } = await import('../../src/modules/subscriptions/trial.catalogue.js')
    for (const selection of [
      { planCode: 'ENTERPRISE', billingCycle: 'MONTHLY', arrangement: 'PAID' },
      { planCode: 'ENTERPRISE', billingCycle: 'MONTHLY', arrangement: 'ENTERPRISE_TRIAL', offerId: trialOffer().offerId },
    ]) {
      for (let retry = 0; retry < 2; retry++) {
        const saved = await setSubscription(f.org.id, selection)
        assert.equal(saved.organisationId, f.org.id)
        assert.equal(saved.plan.code, 'ENTERPRISE')
        assert.equal(saved.billingCycle, 'MONTHLY')
        assert.equal(saved.status, 'PENDING_PAYMENT')
        assert.equal(saved.arrangement, selection.arrangement === 'PAID' ? 'PAID' : 'TRIAL_PENDING')
        assert.equal(saved.onboarding.nextStep, 'COMPLETE_PAYMENT')
        const restored = await getSubscription(f.org.id)
        assert.equal(restored.subscription.arrangement, saved.arrangement)
        assert.equal(restored.subscription.lifecycle.accessGranted, false)
      }
    }
  } finally {
    if (previous === undefined) delete process.env.ENTERPRISE_TRIAL_ENABLED
    else process.env.ENTERPRISE_TRIAL_ENABLED = previous
  }
})
