import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * A verified trial charge has to grant the trial.
 *
 * Before this existed, paying KES 50.00 confirmed the attempt and granted
 * nothing: reconciliation only knew how to activate a paid subscription, so the
 * customer was charged, the attempt said CONFIRMED, and the workspace stayed
 * closed. It is the one failure worth more than the money, so the rules are
 * asserted here rather than left to be discovered on a real card.
 *
 * Asserted against source because both paths read and write through Prisma,
 * which needs a database this suite does not have.
 */
const payments = await readFile(
  new URL('../../src/modules/payments/payment.service.js', import.meta.url),
  'utf8',
)
const repository = await readFile(
  new URL('../../src/modules/payments/payment.repository.js', import.meta.url),
  'utf8',
)
const reconcile = payments.slice(payments.indexOf('async function reconcile'))

describe('trial activation', () => {
  it('grants the trial when a trial attempt confirms', () => {
    assert.match(reconcile, /attempt\.arrangement === 'ENTERPRISE_TRIAL'/,
      'the confirmation path must tell a trial from a sale')
    assert.match(reconcile, /repository\.activateTrial\(/,
      'a confirmed trial charge must call the trial activation, not the paid one')
  })

  it('does not swallow the failure to grant', () => {
    // Scoped to the activation call itself. The withdrawal path below it marks
    // the attempt failed and may swallow that write; the grant may not.
    const at = reconcile.indexOf('repository.activateTrial(')
    assert.ok(at > 0, 'activateTrial must be called')
    const around = reconcile.slice(at, reconcile.indexOf('}', at) + 1)
    assert.doesNotMatch(around, /\.catch\(/,
      'a swallowed activation error leaves a paid customer with no access and no trace')
  })

  it('fixes the trial end date at activation, from the offer', () => {
    assert.match(reconcile, /trialEndsAt: trialEndsAtFrom\(confirmedAt\)/,
      'the term runs from the moment the card was confirmed')
    assert.match(reconcile, /trialTermsVersion: attempt\.consent\.termsVersion/,
      'the version accepted at payment start is stored with the grant')
  })

  it('stores the verifying attempt against the trial', () => {
    assert.match(reconcile, /verificationPaymentId: attempt\.id/,
      'support needs to trace a trial back to the charge that earned it')
  })

  it('withholds a trial that was withdrawn before confirmation', () => {
    assert.match(reconcile, /TRIAL_WITHDRAWN/,
      'a charge confirmed after the offering was removed must be recorded, not granted')
  })

  it('does not shorten an earlier accepted trial after payment confirmation', () => {
    assert.match(reconcile, /attempt\.consent\.termsVersion !== offer\.terms\.version/,
      'an in-flight attempt made under earlier terms needs support review')
    assert.match(reconcile, /TRIAL_TERMS_CHANGED/)
  })

  it('writes ACTIVE_TRIAL, not ACTIVE', () => {
    const activate = repository.slice(repository.indexOf('export function activateTrial'))
    const body = activate.slice(0, activate.indexOf('export function activateSubscription'))
    assert.match(body, /status: 'ACTIVE_TRIAL'/,
      'a trial and a paid subscription must be distinguishable in the row billing reads')
    assert.match(body, /arrangement: 'ENTERPRISE_TRIAL'/,
      'the granted arrangement is written here and nowhere else')
    assert.match(body, /trialEndsAt,/,
      'a trial with no end date cannot be revoked or converted')
  })

  it('moves onboarding on with the grant', () => {
    const activate = repository.slice(repository.indexOf('export function activateTrial'))
    const body = activate.slice(0, activate.indexOf('export function activateSubscription'))
    assert.match(body, /nextStep: 'COMPLETE'/,
      'a granted trial whose onboarding still asks for payment sends the customer in a circle')
  })
})

describe('trial states are distinct', () => {
  it('records a selection as pending, not as a granted trial', async () => {
    const organisations = await readFile(
      new URL('../../src/modules/organisations/organisation.repository.js', import.meta.url), 'utf8')
    const selection = organisations.slice(organisations.indexOf('export function saveSubscriptionSelection'))
    assert.match(selection, /=== 'ENTERPRISE_TRIAL' \? 'TRIAL_PENDING'/,
      'choosing a trial must not mark it as granted')
  })

  it('still refuses an organisation whose trial actually ran', async () => {
    const service = await readFile(
      new URL('../../src/modules/organisations/organisation.subscription.service.js', import.meta.url), 'utf8')
    const eligibility = service.slice(service.indexOf('export async function getTrialOffer'))
    assert.match(eligibility, /already used its Enterprise trial/,
      'the one-trial-per-organisation rule must not have been dropped with the bug')
  })
})

describe('the trial block the browser parses', () => {
  /**
   * This is the gap that made every trial status poll fail.
   *
   * present() shaped the response for every payment and never emitted a `trial`
   * block. The client refuses an ENTERPRISE_TRIAL attempt without one, so the
   * server answered 200 and the page still said "we couldn't check this
   * payment" -- on the billing screen, the status page, and the retry button.
   * Nothing in the suite compared the two shapes, so the disagreement was
   * invisible until a customer hit it.
   */
  it('is emitted for a trial attempt, and only for a trial', () => {
    const present = payments.slice(payments.indexOf('function present'))
    assert.match(present, /attempt\.arrangement === 'ENTERPRISE_TRIAL'\) view\.trial = trialView\(attempt\)/,
      'a trial attempt must carry the block the client requires')
  })

  it('carries every field the client validates', async () => {
    const client = await readFile(
      new URL('../../../frontend/src/modules/payments/services/paymentApi.js', import.meta.url), 'utf8')
    const required = ['verificationStatus', 'verificationMode', 'verificationAmountMinor',
      'activationStatus', 'organisationStatus', 'refundStatus']
    // Anchored on the declaration, not the first mention: the comment above the
    // function names it, and slicing there would read the comment instead.
    // The rest of the file: the function is the last one defined, so everything
    // from its declaration onward is its body. Earlier attempts to trim this
    // with indexOf cut the object literal off and asserted against a snippet.
    const body = payments.slice(payments.indexOf('function trialView(attempt) {'))
    for (const field of required) {
      // Shorthand properties are still fields: `{ verificationStatus }` emits
      // verificationStatus just as `verificationStatus: value` does, and
      // requiring the colon form would fail on correct code.
      assert.match(body, new RegExp('\\b' + field + '\\b'), 'trialView must emit ' + field)
      assert.match(client, new RegExp('trial\\??\\.' + field),
        'the client reads ' + field + ', so the server must send it')
    }
  })

  it('reports VERIFIED only when the trial was actually granted', () => {
    const view = payments.slice(payments.indexOf('function trialView'))
    assert.match(view, /const granted = status === 'CONFIRMED' && attempt\.subscription\?\.arrangement === 'ENTERPRISE_TRIAL'/,
      'a confirmed charge whose activation failed is not a verified trial')
    assert.match(view, /trialEndsAt/,
      'a trial with no end date was never granted')
  })

  it('does not report an expired verification as pending', () => {
    const view = payments.slice(payments.indexOf('function trialView'))
    assert.match(view, /'FAILED'/,
      'an expired attempt has no popup left to wait for')
  })
})

// Execute the real response mapper and browser parser without booting Prisma or
// making provider calls. This catches disagreements between their contracts.
describe('trial retry response contract', () => {
  async function contract() {
    const { runInNewContext } = await import('node:vm')
    const client = await readFile(new URL('../../../frontend/src/modules/payments/services/paymentApi.js', import.meta.url), 'utf8')
    const lifecycle = await import('../../../frontend/src/modules/subscriptions/services/subscriptionLifecycle.js')
    const mapper = payments.slice(payments.indexOf('function present(attempt) {'), payments.indexOf('export async function start('))
    const browser = client.replace(/^import .*$/gm, '').replace(/\bexport /g, '')
    return runInNewContext(`${mapper}\n${browser}\n({ present, parsePayment, paymentInProgress, canRetryPayment, paymentVerified })`, { ...lifecycle })
  }

  const attempt = (status, extra = {}) => ({
    id: 'trial-attempt', method: 'CARD', arrangement: 'ENTERPRISE_TRIAL',
    currency: 'KES', amountMinor: 5000, status,
    createdAt: new Date('2026-11-23T10:00:00Z'), ...extra,
  })

  for (const status of ['FAILED', 'CANCELLED', 'EXPIRED']) {
    it(`allows a new trial after ${status} without pretending activation is running`, async () => {
      const api = await contract()
      const response = api.present(attempt(status))
      const parsed = api.parsePayment(response)
      assert.ok(parsed)
      assert.equal(parsed.trial.activationStatus, 'NOT_STARTED')
      assert.equal(parsed.trial.organisationStatus, 'NOT_STARTED')
      assert.equal(api.paymentInProgress(parsed), false)
      assert.equal(api.canRetryPayment(parsed), true)
      assert.equal(api.paymentVerified(parsed), false)
      assert.equal('accessCode' in response, false)
      assert.equal('failureReason' in response, false)
    })
  }

  for (const [status, extra] of [
    ['PENDING', { accessCode: 'checkout-code' }],
    ['CONFIRMED', {}],
    ['CONFIRMED', { subscription: { arrangement: 'ENTERPRISE_TRIAL', trialEndsAt: new Date('2027-04-23') } }],
  ]) {
    it(`blocks duplicate checkout for ${status} ${extra.subscription ? 'granted' : 'ungranted'} trial`, async () => {
      const api = await contract()
      const parsed = api.parsePayment(api.present(attempt(status, extra)))
      assert.ok(parsed)
      assert.equal(api.canRetryPayment(parsed), false)
      assert.equal(api.paymentVerified(parsed), Boolean(extra.subscription))
    })
  }

  it('keeps a normal paid failure retryable', async () => {
    const api = await contract()
    const parsed = api.parsePayment(api.present(attempt('FAILED', { arrangement: 'PAID', amountMinor: 3999900 })))
    assert.ok(parsed)
    assert.equal(api.canRetryPayment(parsed), true)
  })

  it('shows failure details and allows trial retry without an in-memory plan', async () => {
    const page = await readFile(new URL('../../../frontend/src/modules/payments/pages/PaymentProcessingPage.jsx', import.meta.url), 'utf8')
    assert.match(page, /\{failed && <PaymentFailedPage/)
    assert.match(page, /\(trial \|\| Boolean\(selectedPlan && billingCycle\)\)/)
  })

  it('stores the provider decline detail rather than only FAILED', () => {
    assert.match(reconcile, /data\?\.gateway_response, data\?\.message/)
    assert.match(reconcile, /markAttemptFailed\(attempt\.id, reason\.slice\(0, 200\)\)/)
  })
})
