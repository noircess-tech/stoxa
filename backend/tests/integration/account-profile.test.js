import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { parseSignup, parseProfile } from '../../src/modules/authentication/auth.validation.js'
import { presentAccount } from '../../src/modules/authentication/session.view.js'

const signup = { firstName: 'First', lastName: 'Last', username: ' Mixed.Name ', email: 'a@example.com', phoneNumber: '+254700000000', password: 'GoodPassword1!', termsAccepted: true }
it('normalizes and validates the actual frontend username rules', () => {
  assert.equal(parseSignup(signup).value.username, 'mixed.name')
  for (const username of ['', 'ab', '_start', 'has space', 'a'.repeat(31)]) {
    assert.ok(parseSignup({ ...signup, username }).fields.username)
  }
  for (const username of ['abc', 'a._-1', 'a'.repeat(30)]) assert.equal(parseSignup({ ...signup, username }).ok, true)
})
it('allows only profile fields and never changes identity, status or credentials', () => {
  const parsed = parseProfile({ ...signup, firstName: ' Updated ', status: 'ACTIVE', accountId: 'victim' })
  assert.deepEqual(parsed.value, { firstName: 'Updated', lastName: 'Last', phoneNumber: '+254700000000', username: 'mixed.name' })
  assert.ok(parseProfile({ ...signup, username: 'not an identifier' }).fields.username)
  assert.equal(parseProfile({ ...signup, jobTitle: ' Buyer ' }).value.jobTitle, 'Buyer')
  assert.equal(parseProfile({ ...signup, jobTitle: '' }).value.jobTitle, '')
  assert.ok(parseProfile({ ...signup, jobTitle: 'x'.repeat(101) }).fields.jobTitle)
  assert.equal(Object.hasOwn(parseProfile({ ...signup, profilePhotoUrl: 'https://example.test/photo' }).value, 'profilePhotoUrl'), false)
  const legacyProfile = { firstName: signup.firstName, lastName: signup.lastName, phoneNumber: signup.phoneNumber }
  assert.equal(Object.hasOwn(parseProfile(legacyProfile).value, 'username'), false)
  for (const field of ['firstName', 'lastName', 'phoneNumber']) assert.equal(parseProfile({ ...signup, [field]: '' }).ok, false)
})
it('presents username and tolerates nullable legacy usernames', () => {
  assert.equal(presentAccount({ ...signup, username: 'mixed.name' }).username, 'mixed.name')
  assert.equal(presentAccount({ email: 'legacy@example.com' }).username, null)
  assert.equal('password' in presentAccount(signup), false)
})
it('protects profile editing with authentication and CSRF', async () => {
  const routes = await readFile(new URL('../../src/modules/authentication/auth.routes.js', import.meta.url), 'utf8')
  assert.match(routes, /post\('\/organisation\/profile', authenticate, csrfProtection, controller.updateProfile\)/)
})
it('serializes organisation creation and returns the same owner membership on replay', async () => {
  const repository = await readFile(new URL('../../src/modules/organisations/organisation.repository.js', import.meta.url), 'utf8')
  assert.match(repository, /pg_advisory_xact_lock/)
  assert.match(repository, /return \{ organisation: owned.organisation, membership: owned/)
})

it('requires explicit current trial consent and preserves confirmed quote binding', async () => {
  const { parseStartPayment, parseQuoteQuery } = await import('../../src/modules/payments/payment.validation.js')
  const payment = { planCode: 'ENTERPRISE', billingCycle: 'ANNUAL', method: 'CARD', arrangement: 'ENTERPRISE_TRIAL',
    expectedAmountMinor: 5000, idempotencyKey: 'trial-key', quoteId: 'trial-quote', configurationQuoteId: 'configured-quote' }
  assert.throws(() => parseStartPayment(payment))
  const result = parseStartPayment({ ...payment, consent: { accepted: true, termsVersion: 'current' } })
  assert.equal(result.configurationQuoteId, 'configured-quote')
  assert.deepEqual(result.consent, { accepted: true, termsVersion: 'current' })
  assert.equal(parseQuoteQuery({ planCode: 'STARTER', billingCycle: 'MONTHLY', configurationQuoteId: 'configured-quote' }).configurationQuoteId, 'configured-quote')
})
