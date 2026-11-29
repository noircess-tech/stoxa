import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * `abandoned` is not a failure.
 *
 * Paystack reports a transaction as abandoned as soon as it exists with no
 * completed charge, which is true of every transaction between `initialize`
 * and the customer opening the popup. The status page polls immediately on
 * mount, so treating `abandoned` as terminal failed the payment about five
 * seconds after it was created — the customer arrived at a page that already
 * said failed, before they had a chance to pay.
 *
 * This is the bug that made the first real card payment look broken.
 */
const source = (path) => readFile(new URL(path, import.meta.url), 'utf8')

describe('reconcile statuses', () => {
  it('does not treat abandoned as terminal', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')

    const terminal = service.match(/if \(\[([^\]]*)\]\.includes\(providerStatus\)\)/)
    assert.ok(terminal, 'the terminal list should exist')
    assert.ok(!/abandoned/.test(terminal[1]),
      'abandoned is the resting state of an unpaid attempt, not a failure')
    assert.match(terminal[1], /failed/, 'a genuine failure is still terminal')
  })
})

describe('status polling', () => {
  it('does not call the provider on every poll', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const block = service.slice(service.indexOf('export async function status'))

    // The page polls every 5s; without a guard one payment produces hundreds of
    // provider calls and earns a rate limit.
    assert.match(block, /lastCheckedAt/, 'the last check time should gate reconciliation')
  })

  it('records the check whatever the provider answered', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    assert.match(service, /touchAttemptChecked/,
      'a pending result should still stamp the check time')
  })
})
