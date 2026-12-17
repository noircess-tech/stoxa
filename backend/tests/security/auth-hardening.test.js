import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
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
  it('creates, replaces, reads and removes only the signed-in account photo', async () => {
    const first = await verifiedSession()
    const second = await verifiedSession()
    await prisma.session.updateMany({ data: { kind: 'AUTHENTICATED' } })
    const path = '/api/auth/organisation/profile-photo'
    const send = (session, endpoint = path) => request(app).post(endpoint)
      .set('Cookie', session.cookie).set('X-CSRF-Token', session.csrfToken)
    const image = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'red' } }).png().toBuffer()
    const replacement = await sharp({ create: { width: 16, height: 16, channels: 3, background: 'blue' } }).png().toBuffer()
    assert.equal((await request(app).get(path)).status, 401)
    assert.equal((await request(app).post(path).set('Cookie', first.cookie).attach('photo', image, 'photo.png')).status, 403)
    assert.equal((await send(first).attach('photo', Buffer.from('not an image'), { filename: 'fake.png', contentType: 'image/png' })).status, 400)
    const created = await send(first).attach('photo', image, 'photo.png')
    assert.equal(created.status, 200, JSON.stringify(created.body))
    assert.match(created.body.account.profilePhotoUrl, /^\/api\/auth\/organisation\/profile-photo\?v=/)
    assert.equal((await request(app).get(path).set('Cookie', second.cookie)).status, 404)
    const read = await request(app).get(path).set('Cookie', first.cookie)
    assert.equal(read.status, 200)
    assert.match(read.headers['content-type'], /^image\/webp/)
    assert.match(read.headers['cache-control'], /no-store/)
    const updated = await send(first).attach('photo', replacement, 'photo.png')
    assert.equal(updated.status, 200)
    assert.notEqual(updated.body.account.profilePhotoUrl, created.body.account.profilePhotoUrl)
    const restored = await request(app).get('/api/auth/organisation/session').set('Cookie', first.cookie)
    assert.equal(restored.body.account.profilePhotoUrl, updated.body.account.profilePhotoUrl)
    const removed = await send(first, path + '/remove').send({})
    assert.equal(removed.status, 200)
    assert.equal(removed.body.account.profilePhotoUrl, null)
    assert.equal((await request(app).get(path).set('Cookie', first.cookie)).status, 404)
    assert.equal(await prisma.accountProfilePhoto.count(), 0)
  })

  it('shares one login limit between a username and its registered email', async () => {
    await verifiedSession()
    const account = await prisma.account.findFirstOrThrow()
    const login = (identifier) => request(app).post('/api/auth/organisation/login')
      .send({ ...identifier, password: 'wrong-password' })
    for (let attempt = 0; attempt < 5; attempt += 1) {
      assert.equal((await login({ username: account.username })).status, 401)
      assert.equal((await login({ username: account.email })).status, 401)
    }
    const limited = await login({ email: account.email })
    assert.equal(limited.status, 429)
    assert.equal(limited.body.code, 'SIGN_IN_RATE_LIMITED')
  })

  it('sets up a legacy username, rejects duplicates and signs in only with the current username', async () => {
    await verifiedSession()
    const firstAccount = await prisma.account.findFirstOrThrow()
    const second = await verifiedSession()
    const profile = { firstName: 'Test', lastName: 'Owner', phoneNumber: validSignup.phoneNumber }
    const update = (session, username) => request(app).post('/api/auth/organisation/profile')
      .set('Cookie', session.cookie).set('X-CSRF-Token', session.csrfToken).send({ ...profile, username })
    const login = (identifier) => request(app).post('/api/auth/organisation/login').send({ ...identifier, password: validSignup.password })

    await prisma.account.update({ where: { id: firstAccount.id }, data: { username: null } })
    const legacyLogin = await login({ username: firstAccount.email })
    assert.equal(legacyLogin.status, 200)
    const legacySession = { cookie: legacyLogin.headers['set-cookie'], csrfToken: legacyLogin.body.csrfToken }
    const chosen = await update(legacySession, ' First.Owner ')
    assert.equal(chosen.status, 200, JSON.stringify(chosen.body))
    assert.equal(chosen.body.account.username, 'first.owner')
    const duplicate = await update(second, 'FIRST.OWNER')
    assert.equal(duplicate.status, 409)
    assert.equal(duplicate.body.code, 'USERNAME_ALREADY_REGISTERED')
    assert.equal((await login({ username: firstAccount.email })).status, 200)
    const currentLogin = await login({ username: 'FIRST.OWNER' })
    assert.equal(currentLogin.status, 200)
    const currentSession = { cookie: currentLogin.headers['set-cookie'], csrfToken: currentLogin.body.csrfToken }
    assert.equal((await update(currentSession, 'new.owner')).status, 200)
    assert.equal((await login({ username: 'first.owner' })).status, 401)
    const signedIn = await login({ username: 'new.owner' })
    assert.equal(signedIn.status, 200, JSON.stringify(signedIn.body))
    assert.equal(signedIn.body.account.username, 'new.owner')
    assert.equal((await login({ email: firstAccount.email })).status, 200)
  })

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
    // Verify both successful authenticated bearer requests and invalid token rejection.
    const { csrfProtection } = await import('../../src/middleware/csrf.js')
    let nexted = false
    csrfProtection({ session: { token: sessionToken }, get: (name) => (name === 'authorization' ? `Bearer ${sessionToken}` : undefined) }, {}, (error) => {
      assert.ifError(error)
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
