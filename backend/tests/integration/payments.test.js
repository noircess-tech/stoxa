import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseQuoteQuery,
  parseStartPayment,
  amountFor,
  paymentMethods,
} from '../../src/modules/payments/payment.validation.js'
import { addBillingPeriod } from '../../src/modules/payments/billing-period.js'
import { TRIAL_TERMS_VERSION } from '../../src/modules/subscriptions/trial.catalogue.js'

/**
 * Pricing, request validation and period arithmetic. These are the parts where a
 * mistake costs money, so they are checked without a database.
 */

describe('payment quote', () => {
  it('prices the same selection as the plan endpoint', () => {
    assert.equal(amountFor('ENTERPRISE', 'ANNUAL').amountMinor, 38399040)
    assert.equal(amountFor('ENTERPRISE', 'MONTHLY').amountMinor, 3999900)
    assert.equal(amountFor('STARTER', 'MONTHLY').amountMinor, 299900)
  })

  it('rejects an unknown plan or cycle with the field named', () => {
    assert.throws(() => parseQuoteQuery({ planCode: 'PLATINUM', billingCycle: 'MONTHLY' }),
      (error) => error.code === 'VALIDATION_FAILED' && 'planCode' in error.details)
    assert.throws(() => parseQuoteQuery({ planCode: 'STARTER', billingCycle: 'WEEKLY' }),
      (error) => 'billingCycle' in error.details)
  })

  it('normalises case so the client cannot fail on it', () => {
    assert.deepEqual(parseQuoteQuery({ planCode: ' growth ', billingCycle: 'annual' }),
      { planCode: 'GROWTH', billingCycle: 'ANNUAL', arrangement: 'PAID', offerId: null })
  })

  /**
   * A quote that does not name an arrangement is a paid one.
   *
   * The paid checkout shipped first and never sent the parameter. Treating its
   * absence as an error would break every existing client to add a feature it
   * does not use.
   */
  it('treats a missing arrangement as a paid quote', () => {
    assert.equal(parseQuoteQuery({ planCode: 'STARTER', billingCycle: 'MONTHLY' }).arrangement, 'PAID')
  })

  it('refuses a trial quote that names no offer', () => {
    assert.throws(
      () => parseQuoteQuery({ planCode: 'ENTERPRISE', billingCycle: 'ANNUAL', arrangement: 'ENTERPRISE_TRIAL' }),
      (error) => error.code === 'VALIDATION_FAILED' && Boolean(error.details?.offerId),
    )
  })
})

describe('start payment', () => {
  const base = {
    planCode: 'STARTER',
    billingCycle: 'MONTHLY',
    method: 'MPESA',
    expectedAmountMinor: 299900,
    idempotencyKey: 'key-1',
    phoneNumber: '+254712345678',
  }

  it('accepts a valid M-PESA request', () => {
    const result = parseStartPayment(base)
    assert.equal(result.method, 'MPESA')
    assert.equal(result.phoneNumber, '+254712345678')
    assert.equal(result.tillNumber, null)
  })

  /**
   * The customer's own confirmation of the price. Without it there is nothing to
   * compare the server total against, so an overcharge could not be detected.
   */
  it('requires expectedAmountMinor', () => {
    assert.throws(() => parseStartPayment({ ...base, expectedAmountMinor: undefined }),
      (error) => 'expectedAmountMinor' in error.details)
    assert.throws(() => parseStartPayment({ ...base, expectedAmountMinor: 1.5 }),
      (error) => 'expectedAmountMinor' in error.details)
  })

  it('requires an idempotency key so a retry cannot double charge', () => {
    assert.throws(() => parseStartPayment({ ...base, idempotencyKey: '' }),
      (error) => 'idempotencyKey' in error.details)
    assert.throws(() => parseStartPayment({ ...base, idempotencyKey: 'x'.repeat(129) }),
      (error) => 'idempotencyKey' in error.details)
  })

  it('requires a usable phone number for M-PESA', () => {
    assert.throws(() => parseStartPayment({ ...base, phoneNumber: 'abc' }),
      (error) => 'phoneNumber' in error.details)
    assert.throws(() => parseStartPayment({ ...base, phoneNumber: '12345' }),
      (error) => 'phoneNumber' in error.details)
    assert.throws(() => parseStartPayment({ ...base, phoneNumber: '+256712345678' }),
      (error) => 'phoneNumber' in error.details)
    assert.throws(() => parseStartPayment({ ...base, phoneNumber: '0712345678' }),
      (error) => 'phoneNumber' in error.details)
    assert.equal(parseStartPayment({ ...base, phoneNumber: '254712345678' }).phoneNumber, '254712345678')
  })

  it('requires digits only for a till number', () => {
    const till = { ...base, method: 'MPESA_TILL', tillNumber: '123456', phoneNumber: '' }
    assert.equal(parseStartPayment(till).tillNumber, '123456')
    assert.throws(() => parseStartPayment({ ...till, tillNumber: '12-34-56' }),
      (error) => 'tillNumber' in error.details)
  })

  it('does not require a phone number for card', () => {
    const card = { ...base, method: 'CARD', phoneNumber: '' }
    assert.equal(parseStartPayment(card).method, 'CARD')
  })

  it('accepts every method the checkout offers', () => {
    for (const method of paymentMethods) {
      const request = { ...base, method, tillNumber: '123456' }
      assert.equal(parseStartPayment(request).method, method)
    }
  })

  it('accepts each trial method with KES 50 and current consent', () => {
    for (const method of paymentMethods) {
      const request = { ...base, planCode: 'ENTERPRISE', arrangement: 'ENTERPRISE_TRIAL', method,
        expectedAmountMinor: 5000, tillNumber: '123456',
        consent: { accepted: true, termsVersion: TRIAL_TERMS_VERSION } }
      const parsed = parseStartPayment(request)
      assert.equal(parsed.method, method)
      assert.equal(parsed.arrangement, 'ENTERPRISE_TRIAL')
      assert.equal(parsed.expectedAmountMinor, 5000)
      assert.equal(parsed.consent.termsVersion, request.consent.termsVersion)
    }
  })

  it('rejects trial payment without accepted terms for every method', () => {
    for (const method of paymentMethods) {
      assert.throws(() => parseStartPayment({ ...base, planCode: 'ENTERPRISE',
        arrangement: 'ENTERPRISE_TRIAL', method, expectedAmountMinor: 5000, tillNumber: '123456' }),
      (error) => Boolean(error.details?.consent))
    }
  })

  it('rejects an unknown method', () => {
    assert.throws(() => parseStartPayment({ ...base, method: 'BITCOIN' }),
      (error) => 'method' in error.details)
  })
})

describe('billing period', () => {
  /**
   * A month-end start must not skip into the following month. January 31 plus a
   * month is the last day of February, not March 3.
   */
  it('ends a monthly period on the last day of the next month', () => {
    const start = new Date('2026-01-31T10:00:00Z')
    const end = addBillingPeriod(start, 'MONTHLY')
    assert.equal(end.getUTCMonth(), 1, 'February')
    assert.equal(end.getUTCDate(), 28)
  })

  it('adds exactly one year for annual billing', () => {
    const start = new Date('2026-03-15T10:00:00Z')
    const end = addBillingPeriod(start, 'ANNUAL')
    assert.equal(end.getUTCFullYear(), 2027)
    assert.equal(end.getUTCMonth(), 2)
    assert.equal(end.getUTCDate(), 15)
  })

  it('keeps the day for an ordinary month', () => {
    assert.equal(addBillingPeriod(new Date('2026-05-10T00:00:00Z'), 'MONTHLY').getUTCDate(), 10)
  })

  it('does not mutate the date it is given', () => {
    const start = new Date('2026-01-15T00:00:00Z')
    addBillingPeriod(start, 'ANNUAL')
    assert.equal(start.getUTCFullYear(), 2026)
  })
})
