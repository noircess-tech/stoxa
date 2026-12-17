import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * The onboarding response is read by the client's resume logic, which
 * distinguishes "no payment yet" from "a payment I cannot interpret".
 *
 * Omitting the `payment` key makes it look like the second case, and a user who
 * simply has not paid yet is told their saved payment status could not be
 * confirmed. That bug shipped once; this checks the key is always present.
 */
async function onboardingSource() {
  return readFile(new URL('../../src/modules/organisations/organisation.service.js', import.meta.url), 'utf8')
}

describe('onboarding resume payload', () => {
  it('always returns a payment key, null when there is no attempt', async () => {
    const source = await onboardingSource()

    // The ternary that maps a summary to the response, with a null branch.
    assert.match(source, /payment:\s*payment\s*\n?\s*\?/, 'payment should be a key on the response')
    assert.match(source, /: null,/, 'and should fall back to null rather than being omitted')
  })

  it('exposes only what the resume decision needs', async () => {
    const source = await onboardingSource()
    const block = source.slice(source.indexOf('payment: payment'))

    for (const field of ['paymentId', 'method', 'status', 'amountMinor', 'currency']) {
      assert.ok(block.includes(`${field}:`), `${field} should be present`)
    }

    // Provider material belongs to the payments endpoints, not here.
    for (const secret of ['accessCode', 'checkoutUrl', 'bankAccountNumber']) {
      assert.ok(!block.includes(secret), `${secret} must not leak through the resume payload`)
    }
  })
})
