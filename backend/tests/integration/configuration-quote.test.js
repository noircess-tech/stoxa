import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createCatalogue, calculateConfiguration, businessModules, catalogueVersion } from '../../src/modules/subscriptions/configuration-pricing.js'
import { configurationCatalogue } from '../../src/modules/subscriptions/configuration.catalogue.js'
import { makeQuote, assertConfirmedQuote } from '../../src/modules/subscriptions/configuration-quote.js'
import { taxAdjustedRecurringAmountMinor } from '../../src/modules/subscriptions/renewal-pricing.js'

// Explicit fixture settings only; these are NOT production tax/release approvals.
const catalogue = createCatalogue({ enabled: true, released: businessModules.map(x => x.code), taxMode: 'EXCLUSIVE', taxBps: 0, starterWarehouses: 0 })
const draft = { planCode: 'STARTER', billingCycle: 'ANNUAL', moduleAddons: ['MA-02'], capacity: { users: 2, warehouses: 1 } }
const now = new Date('2026-11-23T10:00:00Z')
it('keeps expansion disabled without explicit product settings', () => {
  assert.equal(configurationCatalogue({}).enabled, false)
  assert.throws(() => makeQuote(draft, 'PAID', configurationCatalogue({})), { code: 'CONFIGURATION_UNAVAILABLE' })
})
it('disables automatic tax by default even when old tax settings remain deployed', () => {
  const settings = { SUBSCRIPTION_CONFIGURATION_ENABLED: 'true',
    SUBSCRIPTION_RELEASED_MODULES: businessModules.map(module => module.code).join(','),
    STARTER_INCLUDED_WAREHOUSES: '0', SUBSCRIPTION_TAX_MODE: 'EXCLUSIVE', SUBSCRIPTION_TAX_BPS: '1600' }
  const disabled = configurationCatalogue(settings)
  assert.equal(disabled.enabled, true)
  assert.deepEqual(disabled.tax, { mode: 'DISABLED', rateBps: 0 })
  const quote = makeQuote(draft, 'PAID', disabled, now)
  assert.equal(quote.breakdown.taxMinor, 0)
  assert.equal(quote.breakdown.totalMinor, quote.breakdown.subtotalMinor)
  assert.equal(quote.amountDueMinor, quote.breakdown.subtotalMinor)
  const enabled = configurationCatalogue({ ...settings, SUBSCRIPTION_TAX_ENABLED: 'true' })
  assert.equal(enabled.tax.mode, 'EXCLUSIVE')
  assert.ok(makeQuote(draft, 'PAID', enabled, now).amountDueMinor > quote.amountDueMinor)
  assert.equal(configurationCatalogue({ ...settings, SUBSCRIPTION_TAX_ENABLED: 'true', SUBSCRIPTION_TAX_BPS: 'invalid' }).enabled, false)
})
it('publishes trial availability independently of configuration approval', () => {
  assert.deepEqual(configurationCatalogue({ ENTERPRISE_TRIAL_ENABLED: 'true' }).trialOffer, { enabled: true, durationMonths: 1 })
  assert.deepEqual(configurationCatalogue({}).trialOffer, { enabled: false, durationMonths: 1 })
})
it('removes provable exclusive tax from future renewals without changing the accepted price record', () => {
  const subscription = { configurationVersion: catalogueVersion, recurringAmountMinor: 116000 }
  const snapshot = { breakdown: { subtotalMinor: 100000, taxMinor: 16000, totalMinor: 116000 } }
  assert.equal(taxAdjustedRecurringAmountMinor(subscription, snapshot, { taxEnabled: false }), 100000)
  assert.equal(subscription.recurringAmountMinor, 116000)
  assert.equal(taxAdjustedRecurringAmountMinor(subscription, snapshot, { taxEnabled: true }), 116000)
  assert.throws(() => taxAdjustedRecurringAmountMinor(subscription, null, { taxEnabled: false }),
    { code: 'RENEWAL_PRICE_REVIEW_REQUIRED' })
  assert.equal(taxAdjustedRecurringAmountMinor({ recurringAmountMinor: 116000 }, null, { taxEnabled: false }), 116000)
})
it('prices annual base at 20% discount and uses explicit annual add-on rates', () => {
  const quote = makeQuote(draft, 'PAID', catalogue, now)
  assert.equal(quote.breakdown.baseMinor, 2879040)
  assert.equal(quote.breakdown.moduleMinor, 1500000)
  assert.equal(quote.breakdown.capacityMinor, 2 * 200000 + 750000)
  assert.equal(quote.amountDueMinor, 5529040)
  assert.equal(quote.breakdown.capacity.users, 7)
  assert.equal(quote.breakdown.capacity.warehouses, 1)
})
it('rejects invalid quantities, duplicates, included add-ons and missing dependencies', () => {
  for (const patch of [{ capacity: { users: -1 } }, { capacity: { users: 1.1 } }, { capacity: { users: 2147483647 } },
    { moduleAddons: ['MA-02', 'MA-02'] }, { planCode: 'ENTERPRISE' }, { moduleAddons: [], capacity: { warehouses: 1 } }]) {
    assert.throws(() => makeQuote({ ...draft, ...patch }, 'PAID', catalogue, now))
  }
})
it('blocks unknown tax, unreleased modules and unapproved Starter warehouse allocation', () => {
  for (const settings of [ {}, { taxMode: 'EXCLUSIVE', taxBps: 0 }, { taxMode: 'EXCLUSIVE', taxBps: 0, released: businessModules.map(x => x.code) } ]) {
    assert.throws(() => makeQuote(draft, 'PAID', createCatalogue({ enabled: true, ...settings }), now))
  }
})
it('requires acceptance, current quote id, matching selections and non-expired pricing', () => {
  const quote = makeQuote(draft, 'PAID', catalogue, now)
  const row = { stage: 'PAYMENT', acceptedAt: now, draft, quote }
  const input = { ...draft, arrangement: 'PAID', configurationQuoteId: quote.id }
  assert.equal(assertConfirmedQuote(row, input, catalogue, now).id, quote.id)
  assert.throws(() => assertConfirmedQuote({ ...row, acceptedAt: null }, input, catalogue, now), { code: 'QUOTE_CONFIRMATION_REQUIRED' })
  assert.throws(() => assertConfirmedQuote(row, { ...input, configurationQuoteId: 'foreign' }, catalogue, now))
  assert.throws(() => assertConfirmedQuote(row, { ...input, billingCycle: 'MONTHLY' }, catalogue, now))
  assert.throws(() => assertConfirmedQuote(row, input, catalogue, new Date(now.getTime() + 31 * 60000)), { code: 'QUOTE_EXPIRED' })
  assert.throws(() => assertConfirmedQuote(row, input, { ...catalogue, tax: { mode: 'EXCLUSIVE', rateBps: 1600 } }, now), { code: 'QUOTE_EXPIRED' })
})
it('keeps trial amount due at KES 50 and records the configured post-trial total', () => {
  const quote = makeQuote({ planCode: 'ENTERPRISE', billingCycle: 'ANNUAL', moduleAddons: [], capacity: { users: 2 } }, 'ENTERPRISE_TRIAL', catalogue, now)
  assert.equal(quote.amountDueMinor, 5000)
  assert.equal(quote.breakdown.totalMinor, 38399040 + 400000)
})

it('matches the real frontend configuration pricing engine', async () => {
  const frontend = await import('../../../frontend/src/modules/subscriptions/data/subscriptionConfiguration.js')
  for (const planCode of ['STARTER', 'GROWTH', 'BUSINESS', 'ENTERPRISE']) {
    for (const billingCycle of ['MONTHLY', 'ANNUAL']) {
      const selection = { planCode, billingCycle, moduleAddons: [], capacity: { users: 3, branches: 1 } }
      assert.deepEqual(calculateConfiguration(catalogue, selection), frontend.calculateConfiguration(catalogue, selection))
    }
  }
})

async function configurationService() {
  const { readFile } = await import('node:fs/promises')
  const { runInNewContext } = await import('node:vm')
  const { AppError, conflict } = await import('../../src/utils/AppError.js')
  const text = await readFile(new URL('../../src/modules/subscriptions/configuration.service.js', import.meta.url), 'utf8')
  const state = { row: null, inFlight: null }
  const tx = {
    $queryRaw: async () => [],
    subscription: { findUnique: async () => ({ id: 'sub-1', status: 'PENDING_PAYMENT', configurationVersion: '2026-12-expansion', plan: { code: 'STARTER' }, billingCycle: 'ANNUAL' }) },
    paymentAttempt: { findFirst: async () => state.inFlight },
    subscriptionConfiguration: {
      findUnique: async () => state.row,
      upsert: async ({ create, update }) => (state.row = state.row ? { ...state.row, ...update } : create),
      update: async ({ data }) => (state.row = { ...state.row, ...data }),
    },
  }
  const code = text.replace(/^import .*$/gm, '').replace(/\bexport /g, '')
  const api = runInNewContext(`${code}\n({getConfiguration, saveConfiguration})`, {
    prisma: { ...tx, $transaction: callback => callback(tx) },
    makeQuote, assertConfirmedQuote, AppError, conflict, catalogueVersion: '2026-12-expansion', configurationCatalogue: () => catalogue,
  })
  return { ...api, state }
}

it('persists configure → review → explicit confirm → payment using the frontend payload', async () => {
  const api = await configurationService()
  const review = await api.saveConfiguration('org-1', { action: 'configure', configuration: draft })
  assert.equal(review.configuration.stage, 'REVIEW')
  const quote = review.configuration.quote
  await assert.rejects(api.saveConfiguration('org-1', { action: 'confirm', quoteId: quote.id, termsVersion: quote.termsVersion, accepted: false }))
  const paid = await api.saveConfiguration('org-1', { action: 'confirm', quoteId: quote.id, termsVersion: quote.termsVersion, accepted: true })
  assert.equal(paid.configuration.stage, 'PAYMENT')
  assert.ok(paid.configuration.acceptedAt)
  const restored = await api.getConfiguration('org-1')
  assert.equal(restored.configuration.quote.id, quote.id)
  const next = await api.saveConfiguration('org-1', { action: 'configure', configuration: { ...draft, capacity: { users: 4 } } })
  assert.equal(next.configuration.stage, 'REVIEW')
  assert.equal(next.configuration.acceptedAt, null)
  assert.notEqual(next.configuration.quote.id, quote.id)
})

it('refuses reconfiguration while a payment may still settle', async () => {
  const api = await configurationService()
  api.state.inFlight = { id: 'pending-payment' }
  await assert.rejects(api.saveConfiguration('org-1', { action: 'configure', configuration: draft }), { code: 'PAYMENT_IN_PROGRESS' })
})
