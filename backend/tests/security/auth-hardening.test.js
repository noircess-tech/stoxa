import { randomUUID } from 'node:crypto'
import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { readDeliveredCode, clearDeliveredCodes } from '../../src/modules/authentication/code-delivery.js'

const validSignup = {
  get username() { return 'u' + randomUUID().replaceAll('-', '').slice(0, 20) },
  firstName: 'Test',
  lastName: 'Owner',
  phoneNumber: '+254700000000',
  password: 'Correct-Horse-9!',
  termsAccepted: true,
}

let sequence = 0
const newEmail = () => `sec${(sequence += 1)}.${Date.now()}@example.com`

async function signup(email) {
  const response = await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })
  assert.equal(response.status, 202, JSON.stringify(response.body))
  return response.body.challengeId
}

async function verifiedSession() {
  const challengeId = await signup(newEmail())
  const response = await request(app)
    .post('/api/auth/organisation/email-verification/verify')
    .send({ challengeId, code: readDeliveredCode(challengeId) })
  assert.equal(response.status, 200, JSON.stringify(response.body))
  return {
    cookie: response.headers['set-cookie'],
    csrfToken: response.body.csrfToken,
    sessionToken: response.body.sessionToken,
  }
}

before(async () => {
  await prisma.$queryRaw`SELECT 1`
})

beforeEach(async () => {
  resetRateLimits()
  clearDeliveredCodes()
  await prisma.session.deleteMany()
  await prisma.authChallenge.deleteMany()
  await prisma.account.deleteMany()
})

after(async () => {
  await prisma.$disconnect()
})

describe('session material', () => {
  it('issues a session whose token is stored only as a hash', async () => {
    const { sessionToken } = await verifiedSession()

    const sessions = await prisma.session.findMany({ select: { tokenHash: true } })
    assert.equal(sessions.length, 1)
    assert.notEqual(sessions[0].tokenHash, sessionToken)
    assert.ok(!sessions[0].tokenHash.includes(sessionToken))
  })

  it('scopes the session to the setup kind so it cannot act as a full login', async () => {
    const { sessionToken } = await verifiedSession()
    const session = await prisma.session.findFirst({
      where: { tokenHash: { not: sessionToken } },
      select: { kind: true, portal: true, expiresAt: true },
    })
    assert.equal(session.kind, 'SETUP')
    assert.equal(session.portal, 'ORGANISATION')
    assert.ok(session.expiresAt > new Date())
  })

  it('gives each account a distinct CSRF token', async () => {
    const first = await verifiedSession()
    resetRateLimits()
    const second = await verifiedSession()
    assert.notEqual(first.csrfToken, second.csrfToken)
  })
})

describe('CSRF protection', () => {
  it('accepts a bearer token without a CSRF header (mobile path)', async () => {
    const { sessionToken } = await verifiedSession()
    // No protected route exists yet; assert the middleware contract directly.
    const { csrfProtection } = await import('../../src/middleware/csrf.js')
    let nexted = false
    csrfProtection({ get: (name) => (name === 'authorization' ? `Bearer ${sessionToken}` : undefined) }, {}, () => {
      nexted = true
    })
    assert.equal(nexted, true)
  })

  it('rejects a cookie session with no CSRF header', async () => {
    const { csrfProtection } = await import('../../src/middleware/csrf.js')
    const request_ = {
      get: () => undefined,
      cookies: { stoxa_setup_session: 'some-session-token' },
    }
    const error = await new Promise((resolve) => csrfProtection(request_, {}, resolve))
    assert.equal(error.status, 403)
    assert.equal(error.code, 'CSRF_TOKEN_MISSING')
  })

  it('rejects a CSRF token that does not match the session', async () => {
    const { csrfProtection } = await import('../../src/middleware/csrf.js')
    const request_ = {
      get: (name) => (name.toLowerCase() === 'x-csrf-token' ? 'forged-token-value' : undefined),
      cookies: { stoxa_setup_session: 'some-session-token' },
    }
    const error = await new Promise((resolve) => csrfProtection(request_, {}, resolve))
    assert.equal(error.status, 403)
    assert.equal(error.code, 'CSRF_TOKEN_INVALID')
  })
})

describe('response envelope', () => {
  it('emits code, message and error together so both clients parse it', async () => {
    const challengeId = await signup(newEmail())
    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code: '000000' })

    assert.equal(typeof response.body.code, 'string')
    assert.equal(typeof response.body.message, 'string')
    assert.equal(response.body.error, response.body.message)
  })

  it('never leaks internal error detail for an unexpected failure', async () => {
    // A malformed JSON body is rejected by express.json before any handler.
    const response = await request(app)
      .post('/api/auth/organisation/signup')
      .set('Content-Type', 'application/json')
      .send('{"email":')

    assert.equal(response.status, 400)
    assert.ok(!JSON.stringify(response.body).toLowerCase().includes('syntax'))
  })
})
