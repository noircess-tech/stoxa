import { it } from 'node:test'
import assert from 'node:assert/strict'
import { assertSettlement, assertReusableAuthorization, bankTransferMaterial } from '../../src/modules/payments/provider-contract.js'

const attempt = { id: 'payment-1', providerReference: 'reference-1', currency: 'KES', amountMinor: 5000,
  method: 'CARD', subscription: { organisationId: 'org-1' } }
const settled = { status: 'success', reference: 'reference-1', currency: 'KES', amount: 5000,
  channel: 'card', metadata: { paymentId: 'payment-1', organisationId: 'org-1' }, paid_at: '2026-11-23T10:00:00Z' }

it('accepts only a fully matched verified settlement', () => {
  assert.doesNotThrow(() => assertSettlement(attempt, settled))
  for (const patch of [
    { status: 'pending' }, { reference: 'other' }, { currency: 'USD' }, { amount: 50 },
    { amount: undefined }, { amount: 0 }, { channel: 'bank_transfer' }, { metadata: {} },
    { metadata: { paymentId: 'other', organisationId: 'org-1' } },
    { metadata: { paymentId: 'payment-1', organisationId: 'other' } }, { paid_at: null },
  ]) assert.throws(() => assertSettlement(attempt, { ...settled, ...patch }), { code: 'PAYMENT_VERIFICATION_MISMATCH' })
})

it('matches each method to its actual settlement channel', () => {
  for (const [method, channel] of [['MPESA', 'mobile_money'], ['MPESA_TILL', 'mobile_money'], ['PESALINK', 'bank_transfer']]) {
    assert.doesNotThrow(() => assertSettlement({ ...attempt, method }, { ...settled, channel }))
  }
})

it('persists PesaLink destination, narration and actual provider expiry', () => {
  const material = bankTransferMaterial({ reference: 'reference-1', account_number: '123456',
    transaction_reference: 'narration-1', account_expires_at: '2026-11-23T10:25:00Z',
    bank: { name: 'Bank' }, account_name: 'Paystack' }, 'reference-1')
  assert.equal(material.bankAccountNumber, '123456')
  assert.equal(material.bankNarration, 'narration-1')
  assert.equal(material.expiresAt.toISOString(), '2026-11-23T10:25:00.000Z')
  assert.equal(material.bankName, 'Bank')
})

it('rejects incomplete or foreign transfer instructions', () => {
  assert.throws(() => bankTransferMaterial({}, 'reference-1'))
  assert.throws(() => bankTransferMaterial({ reference: 'other', account_number: '123',
    transaction_reference: '123', account_expires_at: '2026-11-23T10:25:00Z' }, 'reference-1'))
})

async function reconciler({ activationFails = false, provider = settled } = {}) {
  const { readFile } = await import('node:fs/promises')
  const { runInNewContext } = await import('node:vm')
  const service = await readFile(new URL('../../src/modules/payments/payment.service.js', import.meta.url), 'utf8')
  const code = service.slice(service.indexOf('async function reconcile(attempt)'), service.indexOf('export async function handleWebhook'))
  const calls = []
  const reconcile = runInNewContext(`${code}\nreconcile`, {
    saveVerifiedAuthorization: async () => {}, assertSettlement, Date, Number, String, present: value => value,
    isExpired: () => true,
    verifyTransaction: async () => provider,
    chargeStatus: async () => ({ status: 'success' }),
    addBillingPeriod: () => new Date('2026-12-23T10:00:00Z'),
    repository: {
      markAttemptConfirmed: async () => { calls.push('confirmed'); return { ...attempt, status: 'CONFIRMED' } },
      activateSubscription: async () => { calls.push('activated'); if (activationFails) throw Error('database unavailable') },
      markAttemptExpired: async () => { calls.push('expired'); return { ...attempt, status: 'EXPIRED' } },
      touchAttemptChecked: async () => {},
    },
  })
  return { reconcile, calls }
}

it('verifies late settlement even after the checkout window expires', async () => {
  const { reconcile, calls } = await reconciler()
  await reconcile({ ...attempt, subscriptionId: 'subscription-1', billingCycle: 'MONTHLY', status: 'EXPIRED' })
  assert.deepEqual(calls, ['confirmed', 'activated'])
})

it('does not swallow activation failure and can recover the same confirmed payment', async () => {
  const failed = await reconciler({ activationFails: true })
  const row = { ...attempt, subscriptionId: 'subscription-1', billingCycle: 'MONTHLY', status: 'CONFIRMED',
    confirmedAt: new Date(settled.paid_at) }
  await assert.rejects(failed.reconcile(row), /database unavailable/)
  const recovered = await reconciler()
  await recovered.reconcile(row)
  assert.deepEqual(recovered.calls, ['confirmed', 'activated'])
})

it('never confirms or activates on incomplete settlement evidence', async () => {
  const { reconcile, calls } = await reconciler({ provider: { ...settled, amount: undefined } })
  await assert.rejects(reconcile(attempt), { code: 'PAYMENT_VERIFICATION_MISMATCH' })
  assert.deepEqual(calls, [])
})

it('requires a reusable authorisation before granting an automatic-renewal trial', () => {
  const trial = { ...attempt, arrangement: 'ENTERPRISE_TRIAL', consent: { accepted: true, termsVersion: 'current' } }
  assert.throws(() => assertReusableAuthorization(trial, settled), { code: 'REUSABLE_AUTHORIZATION_REQUIRED' })
  assert.throws(() => assertReusableAuthorization(trial, { ...settled, authorization: { reusable: false, authorization_code: 'auth-fixture' } }))
  assert.doesNotThrow(() => assertReusableAuthorization(trial, { ...settled, authorization: { reusable: true, authorization_code: 'auth-fixture' } }))
})
