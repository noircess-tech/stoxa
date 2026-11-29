import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parseChargeOtp, parseStartPayment } from '../../src/modules/payments/payment.validation.js'

/**
 * Direct mobile money charge.
 *
 * The hosted checkout redirects the customer away and, for M-PESA, never sends
 * the prompt the screen promises. A direct charge sends the push to the phone
 * and leaves the customer on the page.
 *
 * These check the parts that do not need a provider: the request shapes and the
 * routing decisions. The provider conversation itself is untested here — there
 * is no key in this environment.
 */
const source = (path) => readFile(new URL(path, import.meta.url), 'utf8')

describe('mpesa direct charge', () => {
  it('routes M-PESA through a charge, not the hosted checkout', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const init = service.slice(service.indexOf('async function initializeWithProvider'))
    const block = init.slice(0, init.indexOf('const data = await initializeTransaction'))

    assert.match(block, /chargeMobileMoney/, 'M-PESA should call /charge')
    assert.match(block, /input\.phoneNumber/, 'the charge needs the number to push to')
  })

  it('asks the charge endpoint for status, not the transaction endpoint', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const block = service.slice(service.indexOf('async function reconcile'))
    const lookup = block.slice(0, block.indexOf('catch'))

    // The two endpoints do not know each other's references, so asking the
    // wrong one returns an error that would look like a provider hiccup and
    // leave the attempt pending forever.
    assert.match(lookup, /chargeStatus/, 'mobile money status comes from /charge')
    assert.match(lookup, /verifyTransaction/, 'hosted transactions still use verify')
  })
})

describe('amount check', () => {
  it('does not mark a payment failed when the provider omits the amount', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const success = service.slice(service.indexOf("providerStatus === 'success'"))

    // Missing amount must not read as a mismatch: that would fail a paid
    // customer and lose both their money and their subscription.
    assert.ok(!/Number\(data\?\.amount\) !== attempt\.amountMinor/.test(success.split('\n')[2]),
      'the guard should tolerate a missing amount')
    assert.match(success, /Number\.isFinite/, 'the amount is only compared when present')
  })
})

describe('charge otp', () => {
  it('accepts a 4-8 digit code and rejects anything else', () => {
    assert.equal(parseChargeOtp({ otp: '1234' }).otp, '1234')
    assert.equal(parseChargeOtp({ otp: ' 12345678 ' }).otp, '12345678')

    for (const otp of ['123', '123456789', 'abcd', '', '12 34']) {
      assert.throws(() => parseChargeOtp({ otp }), (error) => 'otp' in error.details, `${otp} should be rejected`)
    }
  })

  it('requires a phone number when starting an M-PESA payment', () => {
    const base = {
      planCode: 'GROWTH', billingCycle: 'MONTHLY', method: 'MPESA',
      expectedAmountMinor: 799900, idempotencyKey: 'k1',
    }

    assert.throws(() => parseStartPayment(base), (error) => 'phoneNumber' in error.details)
    assert.equal(parseStartPayment({ ...base, phoneNumber: '+254740793959' }).phoneNumber, '+254740793959')
  })
})

describe('mobile money availability', () => {
  it('is gated on configuration, like PesaLink', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')

    // Paystack rejects an initialize that names a channel the account lacks
    // rather than ignoring it, so offering M-PESA before the account supports
    // it fails the request outright.
    assert.match(service, /env\.mpesaEnabled/, 'M-PESA should be switchable without a deploy')
  })

  it('gates the till flow with it, since both use mobile_money', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')

    assert.ok(service.includes("method === 'MPESA' || method === 'MPESA_TILL'"),
      'the till flow shares the channel and fails the same way')
  })
})
