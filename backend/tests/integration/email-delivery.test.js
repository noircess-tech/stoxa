import { randomUUID } from 'node:crypto'
import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import http from 'node:http'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { clearDeliveredCodes } from '../../src/modules/authentication/code-delivery.js'
import { env } from '../../src/config/env.js'
import { sendVerificationCode, EmailDeliveryError } from '../../src/integrations/email/resend.client.js'

const signupBody = {
  get username() { return 'u' + randomUUID().replaceAll('-', '').slice(0, 20) },
  firstName: 'Email',
  lastName: 'Test',
  phoneNumber: '+254700000000',
  password: 'Correct-Horse-9!',
  termsAccepted: true,
}

let sequence = 0
const newEmail = () => `mail${(sequence += 1)}.${Date.now()}@example.com`

/**
 * Stands in for api.resend.com so the transport can be exercised without a
 * real key or any outbound network. Each test sets `reply` to control the
 * response and inspects `received` for what was actually posted.
 */
const stub = { received: [], reply: { status: 200, body: { id: 'email_123' } } }
let server
let originalEndpoint

before(async () => {
  await prisma.$queryRaw`SELECT 1`
  server = http.createServer((req, res) => {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk })
    req.on('end', () => {
      stub.received.push({ url: req.url, headers: req.headers, body: JSON.parse(raw || '{}') })
      res.writeHead(stub.reply.status, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify(stub.reply.body))
    })
  })
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))

  // Point the transport at the stub instead of the real Resend host.
  originalEndpoint = globalThis.fetch
})

beforeEach(async () => {
  resetRateLimits()
  clearDeliveredCodes()
  stub.received = []
  stub.reply = { status: 200, body: { id: 'email_123' } }
  // Ordered child -> parent so foreign keys never block cleanup, and so rows
  // left by other suites do not leak into this one.
  await prisma.auditEvent.deleteMany()
  await prisma.membershipLocation.deleteMany()
  await prisma.organisationMembership.deleteMany()
  await prisma.onboardingProgress.deleteMany()
  await prisma.organisation.deleteMany()
  await prisma.session.deleteMany()
  await prisma.authChallenge.deleteMany()
  await prisma.account.deleteMany()
})

after(async () => {
  globalThis.fetch = originalEndpoint
  await new Promise((resolve) => server.close(resolve))
  await prisma.$disconnect()
})

function redirectFetchToStub() {
  const address = server.address()
  const base = `http://127.0.0.1:${address.port}`
  globalThis.fetch = (url, options) => originalEndpoint(String(url).replace('https://api.resend.com', base), options)
}

describe('Resend transport', () => {
  it('posts the code to the provider using the configured sender', async () => {
    redirectFetchToStub()
    const previousKey = env.resendApiKey
    const previousFrom = env.resendFrom
    env.resendApiKey = 're_test_key'
    env.resendFrom = 'STOXA <onboarding@resend.dev>'

    try {
      await sendVerificationCode({ to: 'owner@example.com', code: '123456', expiresInMinutes: 10 })
    } finally {
      env.resendApiKey = previousKey
      env.resendFrom = previousFrom
    }

    assert.equal(stub.received.length, 1)
    const sent = stub.received[0]
    assert.equal(sent.headers.authorization, 'Bearer re_test_key')
    assert.equal(sent.body.from, 'STOXA <onboarding@resend.dev>')
    assert.deepEqual(sent.body.to, ['owner@example.com'])
    assert.match(sent.body.text, /123456/)
    assert.match(sent.body.html, /123456/)
    assert.match(sent.body.subject, /verification code/i)
  })

  it('refuses to send when no API key is configured', async () => {
    const previousKey = env.resendApiKey
    env.resendApiKey = null
    try {
      await assert.rejects(
        () => sendVerificationCode({ to: 'owner@example.com', code: '123456', expiresInMinutes: 10 }),
        (error) => error instanceof EmailDeliveryError && error.code === 'EMAIL_NOT_CONFIGURED',
      )
    } finally {
      env.resendApiKey = previousKey
    }
  })

  it('distinguishes the shared test-sender 403 from an unverified domain', async () => {
    redirectFetchToStub()
    const previousKey = env.resendApiKey
    const previousFrom = env.resendFrom
    env.resendApiKey = 're_test_key'
    env.resendFrom = 'onboarding@resend.dev'

    try {
      stub.reply = {
        status: 403,
        body: { message: 'You can only send testing emails to your own email address.' },
      }
      await assert.rejects(
        () => sendVerificationCode({ to: 'someone@example.com', code: '123456', expiresInMinutes: 10 }),
        (error) => error.code === 'EMAIL_TEST_RECIPIENT_RESTRICTED',
      )

      stub.reply = { status: 403, body: { message: 'The domain is not verified.' } }
      await assert.rejects(
        () => sendVerificationCode({ to: 'someone@example.com', code: '123456', expiresInMinutes: 10 }),
        (error) => error.code === 'EMAIL_DOMAIN_NOT_VERIFIED',
      )
    } finally {
      env.resendApiKey = previousKey
      env.resendFrom = previousFrom
    }
  })

  it('maps an invalid key to its own code', async () => {
    redirectFetchToStub()
    const previousKey = env.resendApiKey
    const previousFrom = env.resendFrom
    env.resendApiKey = 're_bad'
    env.resendFrom = 'onboarding@resend.dev'

    try {
      stub.reply = { status: 401, body: { message: 'API key is invalid' } }
      await assert.rejects(
        () => sendVerificationCode({ to: 'owner@example.com', code: '123456', expiresInMinutes: 10 }),
        (error) => error.code === 'EMAIL_KEY_REJECTED',
      )
    } finally {
      env.resendApiKey = previousKey
      env.resendFrom = previousFrom
    }
  })

  it('never echoes the code in a provider error message', async () => {
    redirectFetchToStub()
    const previousKey = env.resendApiKey
    const previousFrom = env.resendFrom
    env.resendApiKey = 're_test_key'
    env.resendFrom = 'onboarding@resend.dev'

    try {
      stub.reply = { status: 500, body: { message: 'Internal error' } }
      const error = await sendVerificationCode({ to: 'o@example.com', code: '987654', expiresInMinutes: 10 })
        .then(() => null, (e) => e)
      assert.ok(error instanceof EmailDeliveryError)
      assert.ok(!JSON.stringify({ m: error.message, d: error.details }).includes('987654'))
    } finally {
      env.resendApiKey = previousKey
      env.resendFrom = previousFrom
    }
  })
})

describe('signup when email delivery fails', () => {
  it('does not leave an account behind and returns a clear error', async () => {
    const previousKey = env.resendApiKey
    const previousFrom = env.resendFrom
    // Configured, but pointing nowhere reachable, so the send fails.
    env.resendApiKey = 're_test_key'
    env.resendFrom = 'onboarding@resend.dev'
    redirectFetchToStub()
    stub.reply = { status: 403, body: { message: 'You can only send testing emails to your own email address.' } }

    const email = newEmail()
    try {
      const response = await request(app).post('/api/auth/organisation/signup').send({ ...signupBody, email })

      assert.equal(response.status, 503)
      assert.equal(response.body.code, 'EMAIL_DELIVERY_FAILED')
      // Both readers must find human text.
      assert.equal(response.body.error, response.body.message)
      // The registration was rolled back, so the address is free to retry.
      assert.equal(await prisma.account.count({ where: { email } }), 0)
      assert.equal(await prisma.authChallenge.count(), 0)
    } finally {
      env.resendApiKey = previousKey
      env.resendFrom = previousFrom
    }
  })
})
