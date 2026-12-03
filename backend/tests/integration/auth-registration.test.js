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
  firstName: 'Amina',
  lastName: 'Wanjiku',
  phoneNumber: '+254712345678',
  password: 'Correct-Horse-9!',
  termsAccepted: true,
}

let sequence = 0
function newEmail() {
  sequence += 1
  return `owner${sequence}.${Date.now()}@example.com`
}

/**
 * Signs up and reads the code back from the database-independent path: the
 * development log. Tests run with LOG_VERIFICATION_CODES default (on), so we
 * capture stdout. This exercises the same delivery seam production uses.
 */
async function signupAndGetCode(email) {
  const response = await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })
  assert.equal(response.status, 202, JSON.stringify(response.body))
  return response.body.challengeId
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

describe('POST /api/auth/organisation/signup', () => {
  it('returns 202 with the challenge envelope the web client expects', async () => {
    const email = newEmail()
    const response = await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })

    assert.equal(response.status, 202)
    assert.match(response.body.challengeId, /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/)
    assert.equal(response.body.nextStep, 'VERIFY_EMAIL')
    assert.ok(!Number.isNaN(Date.parse(response.body.expiresAt)))
  })

  it('never echoes the verification code in the response', async () => {
    const response = await request(app)
      .post('/api/auth/organisation/signup')
      .send({ ...validSignup, email: newEmail() })

    const serialised = JSON.stringify(response.body)
    assert.ok(!/\b\d{6}\b/.test(serialised), `response leaked a six-digit code: ${serialised}`)
  })

  it('stores a password hash, never the password', async () => {
    const email = newEmail()
    await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })

    const stored = await prisma.account.findUnique({ where: { email }, select: { passwordHash: true, status: true } })
    assert.ok(stored.passwordHash.startsWith('scrypt$'))
    assert.ok(!stored.passwordHash.includes(validSignup.password))
    assert.equal(stored.status, 'EMAIL_VERIFICATION_PENDING')
  })

  it('stores the code as an HMAC, not plain text', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const challenge = await prisma.authChallenge.findUnique({ where: { id: challengeId } })

    assert.ok(challenge.verifier.length > 20)
    assert.ok(!/^\d{6}$/.test(challenge.verifier))
  })

  it('rejects a duplicate email with the code the client switches on', async () => {
    const email = newEmail()
    await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })
    const second = await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email })

    assert.equal(second.status, 409)
    assert.equal(second.body.code, 'EMAIL_ALREADY_REGISTERED')
    // Both readers must find the text: authApi uses `message`, public forms use `error`.
    assert.equal(typeof second.body.message, 'string')
    assert.equal(second.body.error, second.body.message)
  })

  it('rejects a weak password without creating an account', async () => {
    const email = newEmail()
    const response = await request(app)
      .post('/api/auth/organisation/signup')
      .send({ ...validSignup, email, password: 'password' })

    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'VALIDATION_FAILED')
    assert.ok(response.body.details.password)
    assert.equal(await prisma.account.count({ where: { email } }), 0)
  })

  it('rejects missing terms acceptance', async () => {
    const response = await request(app)
      .post('/api/auth/organisation/signup')
      .send({ ...validSignup, email: newEmail(), termsAccepted: false })

    assert.equal(response.status, 400)
    assert.ok(response.body.details.termsAccepted)
  })

  it('rate limits repeated signups from one IP and sends Retry-After', async () => {
    let last
    for (let attempt = 0; attempt < 11; attempt += 1) {
      last = await request(app).post('/api/auth/organisation/signup').send({ ...validSignup, email: newEmail() })
    }

    assert.equal(last.status, 429)
    assert.equal(last.body.code, 'RATE_LIMITED')
    assert.ok(Number(last.headers['retry-after']) > 0, 'Retry-After drives the client countdown')
  })
})

describe('POST /api/auth/organisation/email-verification/verify', () => {
  it('verifies the right code, marks the account active and sets the session cookie', async () => {
    const email = newEmail()
    const challengeId = await signupAndGetCode(email)
    const { code } = await codeFor(challengeId)

    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code })

    assert.equal(response.status, 200)
    assert.equal(response.body.accountStatus, 'ACTIVE')
    assert.equal(response.body.emailVerified, true)
    assert.equal(response.body.nextStep, 'REGISTER_ORGANISATION')
    assert.equal(typeof response.body.csrfToken, 'string')

    const cookie = response.headers['set-cookie'].join(';')
    assert.match(cookie, /HttpOnly/i)

    const account = await prisma.account.findUnique({ where: { email } })
    assert.equal(account.status, 'ACTIVE')
    assert.ok(account.emailVerifiedAt)
  })

  it('rejects a wrong code and counts the attempt', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code: '000000' })

    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'INVALID_CODE')

    const challenge = await prisma.authChallenge.findUnique({ where: { id: challengeId } })
    assert.equal(challenge.attempts, 1)
  })

  it('burns the challenge after the attempt limit', async () => {
    const challengeId = await signupAndGetCode(newEmail())

    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app).post('/api/auth/organisation/email-verification/verify').send({ challengeId, code: '000000' })
    }

    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code: '000000' })

    assert.equal(response.status, 429)
    assert.equal(response.body.code, 'CHALLENGE_ATTEMPTS_EXCEEDED')

    const challenge = await prisma.authChallenge.findUnique({ where: { id: challengeId } })
    assert.ok(challenge.invalidatedAt, 'challenge must be burned, not left open to guessing')
  })

  it('refuses to reuse a code that already succeeded (replay)', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const { code } = await codeFor(challengeId)

    const first = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code })
    assert.equal(first.status, 200)

    const replay = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code })

    assert.equal(replay.status, 400)
    assert.equal(replay.body.code, 'CHALLENGE_ALREADY_USED')
  })

  it('refuses an expired challenge', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const { code } = await codeFor(challengeId)

    await prisma.authChallenge.update({
      where: { id: challengeId },
      data: { expiresAt: new Date(Date.now() - 1000) },
    })

    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code })

    assert.equal(response.status, 400)
    assert.equal(response.body.code, 'CHALLENGE_EXPIRED')
  })

  it('tells the client the remaining attempts while it still has some', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const response = await request(app)
      .post('/api/auth/organisation/email-verification/verify')
      .send({ challengeId, code: '000000' })

    assert.equal(response.body.details.attemptsRemaining, 4)
  })
})

describe('POST /api/auth/organisation/email-verification/resend', () => {
  it('refuses a resend inside the cooldown with Retry-After', async () => {
    const challengeId = await signupAndGetCode(newEmail())
    const response = await request(app)
      .post('/api/auth/organisation/email-verification/resend')
      .send({ challengeId })

    assert.equal(response.status, 429)
    assert.equal(response.body.code, 'RESEND_TOO_SOON')
    assert.ok(Number(response.headers['retry-after']) > 0)
  })

  it('issues a new challenge and invalidates the old one after the cooldown', async () => {
    const challengeId = await signupAndGetCode(newEmail())

    // Move the issue time back past the cooldown instead of sleeping.
    await prisma.authChallenge.update({
      where: { id: challengeId },
      data: { createdAt: new Date(Date.now() - 120_000) },
    })

    const response = await request(app)
      .post('/api/auth/organisation/email-verification/resend')
      .send({ challengeId })

    assert.equal(response.status, 202)
    assert.notEqual(response.body.challengeId, challengeId)

    const old = await prisma.authChallenge.findUnique({ where: { id: challengeId } })
    assert.ok(old.invalidatedAt, 'the superseded challenge must be invalidated')
  })
})

/**
 * Reads the code through the delivery seam. The code is not stored anywhere
 * readable, which is the point of the design.
 */
async function codeFor(challengeId) {
  const code = readDeliveredCode(challengeId)
  assert.ok(code, 'a code must have been delivered for this challenge')
  return { code }
}
