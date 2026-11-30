import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * A verified trial charge has to grant the trial.
 *
 * Before this existed, paying KES 3.00 confirmed the attempt and granted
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
    assert.match(reconcile, /trialTermsVersion: offer\.terms\.version/,
      'the version agreed to is stored with the grant')
  })

  it('stores the verifying attempt against the trial', () => {
    assert.match(reconcile, /verificationPaymentId: attempt\.id/,
      'support needs to trace a trial back to the charge that earned it')
  })

  it('withholds a trial that was withdrawn before confirmation', () => {
    assert.match(reconcile, /TRIAL_WITHDRAWN/,
      'a charge confirmed after the offering was removed must be recorded, not granted')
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
