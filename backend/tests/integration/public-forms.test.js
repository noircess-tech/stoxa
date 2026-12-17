import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'

const contactBody = {
  submissionId: '3f4b8c1e-9d2a-4a71-b6f5-0c8e7d9a1b23',
  name: 'Amina Wanjiru',
  email: 'amina@example.com',
  subject: 'Pricing question',
  message: 'Do you support multiple branches on the Business plan?',
}

before(async () => {
  await prisma.$queryRaw`SELECT 1`
})

beforeEach(async () => {
  resetRateLimits()
  await prisma.contactMessage.deleteMany()
  await prisma.waitlistSignup.deleteMany()
})

after(async () => {
  await prisma.contactMessage.deleteMany()
  await prisma.waitlistSignup.deleteMany()
  await prisma.$disconnect()
})

describe('POST /api/public/contact', () => {
  it('accepts a message and returns the status the client checks for', async () => {
    const response = await request(app).post('/api/public/contact').send(contactBody)

    assert.equal(response.status, 202)
    assert.deepEqual(response.body, { status: 'received' })
    assert.equal(await prisma.contactMessage.count(), 1)
  })

  it('treats a repeated submissionId as the same message, not a duplicate', async () => {
    // The browser reuses its id when it retries unchanged text.
    await request(app).post('/api/public/contact').send(contactBody).expect(202)
    const second = await request(app).post('/api/public/contact').send(contactBody)

    assert.equal(second.status, 202)
    assert.deepEqual(second.body, { status: 'received' })
    assert.equal(await prisma.contactMessage.count(), 1, 'a retry must not create a second row')
  })

  it('does not overwrite the stored message when a retry follows an edit', async () => {
    await request(app).post('/api/public/contact').send(contactBody).expect(202)
    await request(app)
      .post('/api/public/contact')
      .send({ ...contactBody, message: 'Edited after the fact' })
      .expect(202)

    const stored = await prisma.contactMessage.findFirst()
    assert.equal(stored.message, contactBody.message, 'the first recorded message stands')
  })

  it('returns a readable error the form displays, on both keys', async () => {
    const response = await request(app).post('/api/public/contact').send({ ...contactBody, name: '   ' })

    assert.equal(response.status, 400)
    // The landing form renders `error`; the rest of the API uses `message`.
    assert.equal(response.body.error, response.body.message)
    assert.ok(response.body.error.length > 0)
    assert.equal(response.body.details.fields.name, 'Enter your name.')
  })

  it('collects every invalid field instead of stopping at the first', async () => {
    const response = await request(app)
      .post('/api/public/contact')
      .send({ submissionId: 'not-a-uuid', name: '', email: 'nope', subject: '', message: '' })

    assert.equal(response.status, 400)
    assert.deepEqual(Object.keys(response.body.details.fields).sort(), [
      'email', 'message', 'name', 'subject', 'submissionId',
    ])
  })

  it('enforces length limits server-side', async () => {
    const response = await request(app)
      .post('/api/public/contact')
      .send({ ...contactBody, message: 'x'.repeat(1501) })

    assert.equal(response.status, 400)
    assert.match(response.body.details.fields.message, /under 1500/)
  })

  it('rejects a malformed submissionId so the key space stays predictable', async () => {
    const response = await request(app)
      .post('/api/public/contact')
      .send({ ...contactBody, submissionId: 'been-seen-before' })

    assert.equal(response.status, 400)
    assert.equal(response.body.details.fields.submissionId, 'Invalid submission identifier.')
  })

  it('is rate limited per IP', async () => {
    for (let attempt = 0; attempt < 5; attempt += 1) {
      await request(app)
        .post('/api/public/contact')
        .send({ ...contactBody, submissionId: `3f4b8c1e-9d2a-4a71-b6f5-0c8e7d9a1b${String(attempt).padStart(2, '0')}` })
        .expect(202)
    }

    const limited = await request(app)
      .post('/api/public/contact')
      .send({ ...contactBody, submissionId: '3f4b8c1e-9d2a-4a71-b6f5-0c8e7d9a1bff' })

    assert.equal(limited.status, 429)
    assert.equal(limited.body.code, 'CONTACT_RATE_LIMITED')
    assert.ok(limited.headers['retry-after'], 'the client reads Retry-After for its countdown')
  })
})

describe('POST /api/public/waitlist', () => {
  it('records a signup', async () => {
    const response = await request(app).post('/api/public/waitlist').send({ email: 'new@example.com' })

    assert.equal(response.status, 202)
    assert.deepEqual(response.body, { status: 'received' })
    assert.equal(await prisma.waitlistSignup.count(), 1)
  })

  it('accepts a repeat signup without creating a second row', async () => {
    await request(app).post('/api/public/waitlist').send({ email: 'new@example.com' }).expect(202)
    const second = await request(app).post('/api/public/waitlist').send({ email: 'new@example.com' })

    assert.equal(second.status, 202)
    assert.equal(await prisma.waitlistSignup.count(), 1)
  })

  it('treats a different casing of the same address as the same signup', async () => {
    await request(app).post('/api/public/waitlist').send({ email: 'New@Example.com' }).expect(202)
    await request(app).post('/api/public/waitlist').send({ email: 'new@example.com' }).expect(202)

    assert.equal(await prisma.waitlistSignup.count(), 1)
  })

  it('rejects an invalid address with a readable error', async () => {
    const response = await request(app).post('/api/public/waitlist').send({ email: 'not-an-email' })

    assert.equal(response.status, 400)
    assert.equal(response.body.error, 'Enter a valid email address.')
  })

  it('does not reveal whether an address is already on the list', async () => {
    const first = await request(app).post('/api/public/waitlist').send({ email: 'known@example.com' })
    const second = await request(app).post('/api/public/waitlist').send({ email: 'known@example.com' })

    assert.equal(first.status, second.status)
    assert.deepEqual(first.body, second.body)
  })
})
