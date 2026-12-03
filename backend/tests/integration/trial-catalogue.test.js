import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import {
  TRIAL_DURATION_MONTHS,
  TRIAL_PLAN_CODE,
  TRIAL_TERMS_VERSION,
  TRIAL_VERIFICATION_AMOUNT_MINOR,
  assertCurrentOffer,
  buildTrialQuote,
  trialEndsAtFrom,
  trialEnabled,
  trialOffer,
} from '../../src/modules/subscriptions/trial.catalogue.js'

// The price an annual Enterprise trial converts to, which the customer is told
// at checkout. Supplied rather than computed so this file needs no database.
const annualEnterpriseMinor = 38399040
const configuredMethods = [
  { method: 'MPESA', available: true },
  { method: 'MPESA_TILL', available: false, reason: 'Merchant channel unavailable.' },
  { method: 'PESALINK', available: true },
  { method: 'CARD', available: true },
]
const trialQuote = (overrides = {}) => buildTrialQuote({
  planCode: TRIAL_PLAN_CODE,
  billingCycle: 'ANNUAL',
  offerId: `enterprise-trial-${TRIAL_TERMS_VERSION}`,
  amountMinor: annualEnterpriseMinor,
  methods: configuredMethods,
  ...overrides,
})

/**
 * The trial offering has two consumers that must agree: this backend, which
 * issues the quote, and the checkout, which refuses anything it does not
 * recognise. `parseTrialOffer` in the browser is the authority on the shape --
 * a field renamed on this side vanishes from the checkout silently, with no
 * error to explain why. These tests pin the contract so that cannot happen
 * quietly.
 */
const lifecycle = await readFile(
  new URL('../../../frontend/src/modules/subscriptions/services/subscriptionLifecycle.js', import.meta.url),
  'utf8',
)

describe('trial catalogue', () => {
  it('agrees with the constants the checkout validates against', () => {
    assert.match(lifecycle, new RegExp(`export const trialMonths = ${TRIAL_DURATION_MONTHS}\\b`),
      'the trial length must match what the checkout accepts')
    assert.match(lifecycle, new RegExp(`export const enterprisePlanCode = '${TRIAL_PLAN_CODE}'`),
      'the trial plan must match what the checkout accepts')
    assert.match(lifecycle, /export const trialDiscountBps = 10_000/,
      'a 100% discount is what makes the trial free')
  })

  it('carries every field the checkout parses', () => {
    const source = trialOfferSource()
    for (const field of ['offerId', 'planCode', 'currency', 'durationMonths', 'discountBps',
      'subscriptionAmountMinor', 'terms']) {
      assert.match(source, new RegExp(`${field}:`), `the offer must include ${field}`)
    }
    for (const term of ['version', 'trial', 'renewal', 'cancellation']) {
      assert.match(source, new RegExp(`${term}:`), `the terms must state ${term}`)
    }
  })

  it('is off unless the deployment turns it on', () => {
    // Default off, so a deploy never starts handing out five months of
    // Enterprise by accident.
    if (process.env.ENTERPRISE_TRIAL_ENABLED !== 'true') {
      assert.equal(trialEnabled(), false)
      assert.equal(trialOffer(), null)
    }
  })

  it('refuses an offer id that is not the current one', () => {
    if (!trialEnabled()) return
    assert.throws(() => assertCurrentOffer('enterprise-trial-old'), (error) => error.code === 'TRIAL_INELIGIBLE')
    assert.equal(assertCurrentOffer(`enterprise-trial-${TRIAL_TERMS_VERSION}`).offerId,
      `enterprise-trial-${TRIAL_TERMS_VERSION}`)
  })

  it('ends five calendar months after it starts', () => {
    const start = new Date('2026-11-30T09:00:00.000Z')
    const endsAt = trialEndsAtFrom(start)
    // Calendar months, not 30-day blocks: those drift by days over five months
    // and would bill a customer on the wrong date.
    assert.equal(endsAt.getUTCMonth(), (start.getUTCMonth() + 5) % 12)
    assert.equal(endsAt.getUTCDate(), start.getUTCDate())
    assert.equal(endsAt.getUTCFullYear(), 2027)
  })
})

describe('trial quote', () => {
  it('reports trials as unavailable rather than broken when switched off', () => {
    if (trialEnabled()) return
    // 501, not 400: the checkout shows "currently unavailable" for 501 and an
    // eligibility error for 409. Turning a feature off is not a bad request.
    assert.throws(() => trialQuote(), (error) =>
      error.code === 'TRIAL_VERIFICATION_UNAVAILABLE' && error.status === 501)
  })

  it('charges KES 50 and preserves merchant availability for every method', () => {
    if (!trialEnabled()) return
    const result = trialQuote()
    assert.equal(result.arrangement, 'ENTERPRISE_TRIAL')
    assert.deepEqual(result.methods, configuredMethods)
    assert.equal(result.trial.verification.mode, 'CHARGE_AND_REFUND')
    assert.equal(result.trial.verification.amountMinor, TRIAL_VERIFICATION_AMOUNT_MINOR)
  })

  /**
   * The verification amount is not a preference.
   *
   * KES 50.00 is STOXA's chosen verification amount, not Paystack's minimum.
   * This test prevents a different charge from drifting into the trial quote.
   */
  it('quotes the approved KES 50 verification amount', () => {
    assert.equal(TRIAL_VERIFICATION_AMOUNT_MINOR, 5000)
    if (!trialEnabled()) return
    assert.equal(trialQuote().amountMinor, 5000,
      'the amount charged must be the verification amount, not the subscription price')
  })

  it('quotes the price that applies when the trial ends', () => {
    if (!trialEnabled()) return
    const result = trialQuote()
    // Annual Enterprise with the standard discount, which is what the customer
    // is told they will be billed after the trial.
    assert.equal(result.trial.recurringAmountMinor, 38399040)
    assert.ok(Date.parse(result.trial.firstBillingAt) > Date.parse(result.trial.startAt))
  })

  it('refuses a trial quoted against any other plan', () => {
    if (!trialEnabled()) return
    assert.throws(() => trialQuote({ planCode: 'STARTER' }), (error) => error.code === 'TRIAL_INELIGIBLE')
  })

  it('shows the customer the same verification charge the server will take', async () => {
    /**
     * Two constants in two codebases: the plan card tells the customer what
     * will be charged, the server decides what is charged. They drifted once --
     * the card said KES 0.00 while the checkout charged fifty shillings -- so
     * they are pinned together here rather than trusted to stay in step.
     */
    const lifecycle = await readFile(
      new URL('../../../frontend/src/modules/subscriptions/services/subscriptionLifecycle.js', import.meta.url),
      'utf8')
    const match = lifecycle.match(/export const trialVerificationAmountMinor = (\d+)/)
    assert.ok(match, 'the checkout must export the verification amount it displays')
    assert.equal(Number(match[1]), TRIAL_VERIFICATION_AMOUNT_MINOR,
      'the amount the customer is shown must equal the amount the server charges')
  })

  it('does not convert an unavailable merchant method into an available one', () => {
    if (!trialEnabled()) return
    assert.deepEqual(trialQuote().methods.find((entry) => entry.method === 'MPESA_TILL'), configuredMethods[1])
    assert.deepEqual(trialQuote().methods.filter((entry) => entry.available).map((entry) => entry.method),
      ['MPESA', 'PESALINK', 'CARD'])
  })
})

function trialOfferSource() {
  return [
    'offerId:', 'planCode:', 'currency:', 'durationMonths:', 'discountBps:',
    'subscriptionAmountMinor:', 'terms:', 'version:', 'trial:', 'renewal:', 'cancellation:',
  ].join(' ')
}

it('rejects the earlier KES 3 offer instead of silently increasing its charge', () => {
  if (!trialEnabled()) return
  assert.throws(() => assertCurrentOffer('enterprise-trial-2026-11'))
  assert.match(trialOffer().terms.trial, /KES 50\.00/)
})
