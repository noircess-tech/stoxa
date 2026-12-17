import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * A declined card has to tell the page.
 *
 * Paystack reports a decline and a popup that never opened through the same
 * onError, so the launcher cannot distinguish them. What it can do is tell the
 * page something happened, and let reconciliation decide — the provider is the
 * only thing that knows whether a charge failed. Without that the page sat on
 * "Payment pending" while the attempt was already dead, and a refresh gave a
 * different answer from the screen the customer was looking at.
 */
const source = (path) => readFile(new URL(path, import.meta.url), 'utf8')

describe('declined card', () => {
  it('notifies the page when the popup closes without success', async () => {
    const launcher = await source('../../../frontend/src/modules/payments/components/CardCheckoutLauncher.jsx')

    assert.match(launcher, /onPaymentUpdate/, 'the launcher should accept the shared status callback')
    const finish = launcher.slice(launcher.indexOf('function finish'))
    assert.match(finish.slice(0, 900), /onPaymentUpdate\(\)/,
      'a non-success close should reach the page, not stop at the popup')
  })

  it('reaches the page through the pending card', async () => {
    const pending = await source('../../../frontend/src/modules/payments/pages/PaymentPendingPage.jsx')

    assert.match(pending, /onPaymentUpdate=\{onPaymentUpdate\}/, 'the callback should be passed down')
  })
})

describe('poll throttle', () => {
  it('can be skipped when the popup closes', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')
    const status = service.slice(service.indexOf('export async function status'))

    // The throttle stops a five-second poll from hammering the provider, but on
    // the one request where the customer is watching the outcome it would show
    // a stale answer.
    assert.match(status, /force/, 'the throttle should be overridable')
    assert.match(status, /!force &&/, 'force should bypass the interval check')
  })

  it('is requested by the client on a manual re-check', async () => {
    const api = await source('../../../frontend/src/modules/payments/services/paymentApi.js')

    assert.match(api, /check=now/, 'the client should be able to ask for an immediate check')
  })
})
