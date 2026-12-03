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
  it('requires full settlement verification before confirming a direct charge', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const success = service.slice(service.indexOf("providerStatus === 'success'"))
    assert.match(success, /assertSettlement\(attempt, data\)/)
    assert.ok(success.indexOf('assertSettlement') < success.indexOf('markAttemptConfirmed'))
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

describe('wallet and Till provider payloads', () => {
  async function payload(input) {
    const { runInNewContext } = await import('node:vm')
    const client = await source('../../src/integrations/card-payments/card.client.js')
    const start = client.indexOf('export function chargeMobileMoney(')
    const end = client.indexOf('\n/**', start)
    const code = client.slice(start, end).replace('export ', '')
    const charge = runInNewContext(`${code}\nchargeMobileMoney`, {
      call: (path, request) => ({ path, ...request }),
    })
    return JSON.parse(JSON.stringify(charge({
      email: 'payer@example.com', amountMinor: 1000, currency: 'KES', reference: 'saved-reference', ...input,
    })))
  }

  it('uses mpesa and phone for a wallet', async () => {
    const result = await payload({ phone: '+254700000000' })
    assert.equal(result.path, '/charge')
    assert.deepEqual(result.body.mobile_money, { provider: 'mpesa', phone: '+254700000000' })
    assert.equal(result.body.amount, 1000)
    assert.equal(result.body.reference, 'saved-reference')
  })

  it('uses mptill and account, never phone, for a Till', async () => {
    const result = await payload({ tillNumber: '123456', phone: '+254700000000' })
    assert.equal(result.path, '/charge')
    assert.deepEqual(result.body.mobile_money, { provider: 'mptill', account: '123456' })
  })

  it('enforces wallet minimum and independent Till enablement in quote and start', async () => {
    const { runInNewContext } = await import('node:vm')
    const service = await source('../../src/modules/payments/payment.service.js')
    const fn = service.slice(service.indexOf('export function quoteMethods('), service.indexOf('export function quote(')).replace('export ', '')
    const quote = runInNewContext(`${fn}\nquoteMethods`, {
      env: { paystackSecretKey: 'mock', mpesaEnabled: true, mpesaTillEnabled: false },
      paymentMethods: ['MPESA', 'MPESA_TILL', 'CARD'],
    })
    assert.equal(quote(999).find(x => x.method === 'MPESA').available, false)
    assert.equal(quote(1000).find(x => x.method === 'MPESA').available, true)
    assert.equal(quote(1000).find(x => x.method === 'MPESA_TILL').available, false)
    assert.match(service, /const methodState = quoteMethods\(amountMinor\)/)
  })

  it('applies the Paystack channel maximum to the final amount, including configured totals', async () => {
    const { runInNewContext } = await import('node:vm')
    const service = await source('../../src/modules/payments/payment.service.js')
    const fn = service.slice(service.indexOf('export function quoteMethods('), service.indexOf('export function quote(')).replace('export ', '')
    const quote = runInNewContext(`${fn}\nquoteMethods`, {
      env: { paystackSecretKey: 'mock', mpesaEnabled: true, mpesaTillEnabled: true, pesalinkEnabled: true },
      paymentMethods: ['MPESA', 'MPESA_TILL', 'PESALINK', 'CARD'],
    })
    for (const [method, maximumMinor] of [
      ['MPESA', 15_000_000], ['MPESA_TILL', 25_000_000], ['PESALINK', 99_999_900],
    ]) {
      assert.equal(quote(maximumMinor).find(x => x.method === method).available, true, `${method} at its limit`)
      const over = quote(maximumMinor + 1).find(x => x.method === method)
      assert.equal(over.available, false, `${method} above its limit`)
      assert.match(over.reason, /at most KES/)
    }
    assert.deepEqual(quote(5000).filter(x => x.available).map(x => x.method),
      ['MPESA', 'MPESA_TILL', 'PESALINK', 'CARD'], 'KES 50 trial charge fits all enabled channels')
    assert.equal(quote(38_399_040).find(x => x.method === 'CARD').available, true,
      'Enterprise annual checkout must retain card when mobile money exceeds its limits')
    assert.match(service, /result\.methods = quoteMethods\(result\.amountMinor\)/,
      'the configured quote must use the final payable amount')
  })

  it('reconciles new direct Tills but preserves legacy hosted attempts', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    assert.match(service, /attempt\.method === 'MPESA_TILL'\) && !attempt\.accessCode\s*\? await chargeStatus/)
    const init = service.slice(service.indexOf('async function initializeWithProvider'))
    assert.match(init, /input\.method === 'MPESA' \|\| input\.method === 'MPESA_TILL'/)
    assert.match(init, /tillNumber: input\.method === 'MPESA_TILL' \? input\.tillNumber/)
  })
})
