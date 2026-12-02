import { it } from 'node:test'
import assert from 'node:assert/strict'
import { subscriptionView } from '../../src/modules/subscriptions/subscription-view.js'
const now = new Date('2026-11-23T10:00:00Z')
const trial = { plan: { name: 'Enterprise', includedUsers: 250, moduleCodes: ['FINANCE'] }, arrangement: 'ENTERPRISE_TRIAL', status: 'ACTIVE_TRIAL', billingCycle: 'ANNUAL', trialEndsAt: new Date('2027-04-23'), currentPeriodStart: now,
  recurringAmountMinor: 38399040, effectiveEntitlements: { moduleCodes: ['FINANCE', 'PROJECT'], capacity: { users: 252, branches: 50 } } }
it('returns effective purchased entitlements and accurate trial access', () => {
  const view = subscriptionView(trial, { now, owner: true })
  assert.equal(view.accessGranted, true)
  assert.equal(view.includedUsers, 252)
  assert.deepEqual(view.moduleCodes, ['FINANCE', 'PROJECT'])
  assert.equal(view.currentAmountMinor, 0)
  assert.equal(view.upcomingAmountMinor, 38399040)
  assert.equal(view.autoRenewal, false)
  assert.ok(view.actions.includes('CANCEL_TRIAL'))
})
it('revokes entitlements on cancellation or expiry even before background jobs run', () => {
  for (const patch of [{ status: 'CANCELLED' }, { trialEndsAt: new Date('2026-11-01') }, { trialCancelledAt: now }]) {
    const view = subscriptionView({ ...trial, ...patch }, { now })
    assert.equal(view.accessGranted, false)
    assert.deepEqual(view.moduleCodes, [])
    assert.equal(view.capacity, null)
  }
})
it('does not offer owner actions to other members or promise a refund', () => {
  const view = subscriptionView(trial, { now })
  assert.deepEqual(view.actions, [])
  assert.equal(view.refundStatus, null)
})
