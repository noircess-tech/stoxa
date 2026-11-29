import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * A provider rejection must not strand the checkout.
 *
 * When Paystack refuses to start a transaction — "no active channel" is the
 * real example — nothing is charged and no transaction exists. If the server
 * reports that as an unconfirmed failure, the client keeps its idempotency key
 * and replays it, and every replay returns the attempt the provider already
 * rejected. The user presses retry forever and sees the same error, which reads
 * as the fix not working.
 *
 * The server now answers with a decided failure, and the client treats it as
 * one, so the next press starts a fresh attempt.
 */
const source = (path) => readFile(new URL(path, import.meta.url), 'utf8')

describe('payment start failure', () => {
  it('reports a provider rejection as a decided failure, not an unknown', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const block = service.slice(service.indexOf('await initializeWithProvider'))

    assert.match(block, /PAYMENT_NOT_STARTED/, 'the failure should have its own code')
    // A 5xx makes the client keep the idempotency key and replay the dead attempt.
    assert.match(block, /409/, 'a 4xx tells the client the outcome is known')
  })

  it('still records the provider reason for support', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    assert.match(service, /markAttemptFailed\(attempt\.id/, 'the attempt should still be marked')
  })
})

describe('payment client retry', () => {
  it('does not treat PAYMENT_NOT_STARTED as unconfirmed', async () => {
    const api = await source('../../../frontend/src/modules/payments/services/paymentApi.js')
    const block = api.slice(api.indexOf("payment?.code === 'PAYMENT_NOT_STARTED'"))
    const handler = block.slice(0, block.indexOf('}'))

    assert.ok(block.length > 0, 'the client should know this code')
    assert.ok(!handler.includes('unconfirmed: true'),
      'unconfirmed keeps the idempotency key, which is the bug being fixed')
  })
})
