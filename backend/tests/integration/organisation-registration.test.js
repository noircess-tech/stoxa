import { randomUUID } from 'node:crypto'
import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { readDeliveredCode, clearDeliveredCodes } from '../../src/modules/authentication/code-delivery.js'

const signupBody = {
  get username() { return 'u' + randomUUID().replaceAll('-', '').slice(0, 20) },
  firstName: 'Test',
  lastName: 'Owner',
  phoneNumber: '+254700000000',
  password: 'Correct-Horse-9!',
  termsAccepted: true,
}

const organisationBody = {
  name: 'Nairobi Traders Ltd',
  type: 'Limited company',
  industry: 'Retail',
  countryCode: 'ke',
  businessEmail: 'hello@nairoitraders.co.ke',
  businessPhone: '+254711111111',
  businessAddress: 'Kenyatta Avenue, Nairobi',
}

let sequence = 0
const newEmail = () => `org${(sequence += 1)}.${Date.now()}@example.com`

/** Runs signup + verify and returns everything needed to act as that account. */
async function verifiedAccount() {
  const email = newEmail()
  const signup = await request(app).post('/api/auth/organisation/signup').send({ ...signupBody, email })
  assert.equal(signup.status, 202, JSON.stringify(signup.body))

  const challengeId = signup.body.challengeId
  const verify = await request(app)
    .post('/api/auth/organisation/email-verification/verify')
    .send({ challengeId, code: readDeliveredCode(challengeId) })
  assert.equal(verify.status, 200, JSON.stringify(verify.body))

  return {
    email,
    cookie: verify.headers['set-cookie'],
    csrfToken: verify.body.csrfToken,
    sessionToken: verify.body.sessionToken,
  }
}

function as(account) {
  return {
    post: (path) =>
      request(app).post(path).set('Cookie', account.cookie).set('X-CSRF-Token', account.csrfToken),
    get: (path) => request(app).get(path).set('Cookie', account.cookie),
  }
}

before(async () => {
  await prisma.$queryRaw`SELECT 1`
})

beforeEach(async () => {
  resetRateLimits()
  clearDeliveredCodes()
  await prisma.auditEvent.deleteMany()
  await prisma.onboardingProgress.deleteMany()
  await prisma.membershipLocation.deleteMany()
  await prisma.organisationMembership.deleteMany()
  await prisma.organisation.deleteMany()
  await prisma.session.deleteMany()
  await prisma.authChallenge.deleteMany()
  await prisma.account.deleteMany()
  sequence = 0
})

after(async () => {
  await prisma.$disconnect()
})

describe('POST /api/organisations', () => {
  it('creates the organisation, OWNER membership and onboarding in one response', async () => {
    const account = await verifiedAccount()
    const response = await as(account).post('/api/organisations').send(organisationBody)

    assert.equal(response.status, 201, JSON.stringify(response.body))
    assert.equal(typeof response.body.organisationId, 'string')
    assert.match(response.body.membership.publicId, /^MBR-[A-Z0-9]{8}$/)
    assert.deepEqual({ role: response.body.membership.role, status: response.body.membership.status }, { role: 'OWNER', status: 'ACTIVE' })
    assert.equal(response.body.onboarding.nextStep, 'CHOOSE_PLAN')
    assert.equal(response.body.onboarding.completedAt, null)
  })

  it('persists all three rows together', async () => {
    const account = await verifiedAccount()
    const response = await as(account).post('/api/organisations').send(organisationBody)
    const organisationId = response.body.organisationId

    const [organisation, membership, onboarding] = await Promise.all([
      prisma.organisation.findUnique({ where: { id: organisationId } }),
      prisma.organisationMembership.findFirst({ where: { organisationId } }),
      prisma.onboardingProgress.findUnique({ where: { organisationId } }),
    ])

    assert.equal(organisation.name, organisationBody.name)
    assert.equal(organisation.countryCode, 'KE', 'country code must be normalised to upper case')
    assert.equal(organisation.defaultCurrency, 'KES')
    assert.equal(membership.role, 'OWNER')
    assert.equal(membership.status, 'ACTIVE')
    assert.equal(onboarding.nextStep, 'CHOOSE_PLAN')
  })

  it('writes an audit event', async () => {
    const account = await verifiedAccount()
    await as(account).post('/api/organisations').send(organisationBody)

    const events = await prisma.auditEvent.findMany({ select: { action: true, portal: true } })
    assert.equal(events.length, 1)
    assert.equal(events[0].action, 'ORGANISATION_REGISTERED')
    assert.equal(events[0].portal, 'ORGANISATION')
  })

  it('treats optional registration and tax numbers as absent when blank', async () => {
    const account = await verifiedAccount()
    const response = await as(account)
      .post('/api/organisations')
      .send({ ...organisationBody, registrationNumber: '', taxIdentificationNumber: '   ' })

    assert.equal(response.status, 201)
    const organisation = await prisma.organisation.findUnique({ where: { id: response.body.organisationId } })
    assert.equal(organisation.registrationNumber, null)
    assert.equal(organisation.taxIdentificationNumber, null)
  })

  it('rejects an unauthenticated request before touching the database', async () => {
    const response = await request(app).post('/api/organisations').send(organisationBody)
    assert.equal(response.status, 401)
    assert.equal(await prisma.organisation.count(), 0)
  })

  it('rejects a request with no CSRF token', async () => {
    const account = await verifiedAccount()
    const response = await request(app)
      .post('/api/organisations')
      .set('Cookie', account.cookie)
      .send(organisationBody)

    assert.equal(response.status, 403)
    assert.equal(response.body.code, 'CSRF_TOKEN_MISSING')
    assert.equal(await prisma.organisation.count(), 0)
  })

  it('rejects a forged CSRF token', async () => {
    const account = await verifiedAccount()
    const response = await request(app)
      .post('/api/organisations')
      .set('Cookie', account.cookie)
      .set('X-CSRF-Token', 'not-the-real-token')
      .send(organisationBody)

    assert.equal(response.status, 403)
    assert.equal(response.body.code, 'CSRF_TOKEN_INVALID')
    assert.equal(await prisma.organisation.count(), 0)
  })

  it('accepts a bearer token instead of a cookie (mobile path)', async () => {
    const account = await verifiedAccount()
    const response = await request(app)
      .post('/api/organisations')
      .set('Authorization', `Bearer ${account.sessionToken}`)
      .send(organisationBody)

    assert.equal(response.status, 201, JSON.stringify(response.body))
  })

  it('rejects field-level problems with details the form can highlight', async () => {
    const account = await verifiedAccount()
    const response = await as(account)
      .post('/api/organisations')
      .send({ ...organisationBody, name: '', countryCode: 'KENYA', businessEmail: 'not-an-email' })

    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'VALIDATION_FAILED')
    assert.ok(response.body.details.name)
    assert.ok(response.body.details.countryCode)
    assert.ok(response.body.details.businessEmail)
    assert.equal(await prisma.organisation.count(), 0)
  })

  it('recovers the same organisation after a duplicate submission', async () => {
    const account = await verifiedAccount()
    const first = await as(account).post('/api/organisations').send(organisationBody)
    const second = await as(account).post('/api/organisations').send(organisationBody)

    assert.equal(second.status, 201)
    assert.equal(second.body.organisationId, first.body.organisationId)
    assert.equal(await prisma.organisation.count(), 1)
  })

  it('lets a different owner register the same trading name', async () => {
    const first = await verifiedAccount()
    await as(first).post('/api/organisations').send(organisationBody)

    resetRateLimits()
    const second = await verifiedAccount()
    const response = await as(second)
      .post('/api/organisations')
      .send({ ...organisationBody, businessEmail: 'other@example.com' })

    assert.equal(response.status, 201)
    assert.equal(await prisma.organisation.count(), 2)
  })

  it('refuses an unverified account even with a valid session', async () => {
    const account = await verifiedAccount()
    // Simulate a session issued before verification completed.
    await prisma.account.updateMany({ data: { status: 'EMAIL_VERIFICATION_PENDING', emailVerifiedAt: null } })
    await prisma.session.updateMany({ data: { kind: 'AUTHENTICATED' } })

    const response = await as(account).post('/api/organisations').send(organisationBody)
    assert.ok(response.status === 403 || response.status === 401)
    assert.equal(await prisma.organisation.count(), 0)
  })
})

describe('GET /api/organisations/:organisationId/onboarding', () => {
  it('returns the caller own progress', async () => {
    const account = await verifiedAccount()
    const created = await as(account).post('/api/organisations').send(organisationBody)

    const response = await as(account).get(`/api/organisations/${created.body.organisationId}/onboarding`)
    assert.equal(response.status, 200)
    assert.equal(response.body.nextStep, 'CHOOSE_PLAN')
  })

  it('refuses another account organisation', async () => {
    const owner = await verifiedAccount()
    const created = await as(owner).post('/api/organisations').send(organisationBody)

    resetRateLimits()
    const stranger = await verifiedAccount()
    const response = await as(stranger).get(`/api/organisations/${created.body.organisationId}/onboarding`)

    assert.equal(response.status, 403)
    assert.equal(response.body.code, 'ORGANISATION_ACCESS_DENIED')
    assert.ok(!JSON.stringify(response.body).includes('CHOOSE_PLAN'))
  })

  it('refuses an organisation that does not exist with the same shape', async () => {
    const account = await verifiedAccount()
    const response = await as(account).get('/api/organisations/does-not-exist/onboarding')

    assert.equal(response.status, 403)
    assert.equal(response.body.code, 'ORGANISATION_ACCESS_DENIED')
  })

  it('requires a session', async () => {
    const response = await request(app).get('/api/organisations/anything/onboarding')
    assert.equal(response.status, 401)
  })
})
