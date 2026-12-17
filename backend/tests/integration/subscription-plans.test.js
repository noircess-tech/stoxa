import { after, before, beforeEach, describe, it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { previewPlans } from '../../../shared/onboarding/plans.mjs'

before(async () => {
  await prisma.$queryRaw`SELECT 1`
})

beforeEach(() => {
  resetRateLimits()
})

after(async () => {
  await prisma.$disconnect()
})

/**
 * Reproduces the validator in
 * frontend/src/modules/subscriptions/services/subscriptionApi.js.
 *
 * It is duplicated here deliberately rather than imported: importing the client
 * module would drag in the apiClient and its Vite-only globals. If the client's
 * rules change, this copy must change too, and the comment is the reminder.
 */
function clientAccepts(plans) {
  const planCodes = new Set(previewPlans.map((plan) => plan.code))
  const moduleLabels = new Map(
    previewPlans.flatMap((plan) => plan.modules.map((name) => [name.toUpperCase().replaceAll(' ', '_'), name])),
  )

  const validPlan = (plan) =>
    planCodes.has(plan?.code) &&
    typeof plan.name === 'string' && Boolean(plan.name.trim()) &&
    plan.currency === 'KES' &&
    Number.isSafeInteger(plan.monthlyPriceMinor) && plan.monthlyPriceMinor >= 0 &&
    Number.isInteger(plan.annualDiscountBps) && plan.annualDiscountBps >= 0 && plan.annualDiscountBps <= 10000 &&
    Number.isSafeInteger(plan.includedUsers) && plan.includedUsers >= 0 &&
    Array.isArray(plan.moduleCodes) && plan.moduleCodes.every((code) => moduleLabels.has(code))

  return Array.isArray(plans) && plans.every(validPlan) &&
    new Set(plans.map((plan) => plan.code)).size === plans.length
}

describe('GET /api/subscription/plans', () => {
  it('returns a bare array, which is what the client parses', async () => {
    const response = await request(app).get('/api/subscription/plans')

    assert.equal(response.status, 200)
    assert.ok(Array.isArray(response.body), 'the client rejects anything that is not an array')
  })

  it('satisfies the client validator without any tolerance', async () => {
    const { body } = await request(app).get('/api/subscription/plans')

    assert.ok(clientAccepts(body), 'the real client would show "We could not load subscription plans"')
  })

  it('offers every plan the client knows about, once each', async () => {
    const { body } = await request(app).get('/api/subscription/plans')

    assert.deepEqual(body.map((plan) => plan.code).sort(), ['BUSINESS', 'ENTERPRISE', 'GROWTH', 'STARTER'])
  })

  it('prices match the shared catalogue the landing pages display', async () => {
    const { body } = await request(app).get('/api/subscription/plans')

    for (const plan of body) {
      const shared = previewPlans.find((entry) => entry.code === plan.code)
      assert.ok(shared, `${plan.code} is missing from the shared catalogue`)
      assert.equal(plan.monthlyPriceMinor, shared.monthlyPriceMinor, `${plan.code} price drifted`)
      assert.equal(plan.includedUsers, shared.includedUsers, `${plan.code} user allowance drifted`)
    }
  })

  it('derives every module code from its display name', async () => {
    const { body } = await request(app).get('/api/subscription/plans')
    const moduleLabels = new Map(
      previewPlans.flatMap((plan) => plan.modules.map((name) => [name.toUpperCase().replaceAll(' ', '_'), name])),
    )

    for (const plan of body) {
      const shared = previewPlans.find((entry) => entry.code === plan.code)
      const expected = shared.modules.map((name) => name.toUpperCase().replaceAll(' ', '_'))
      assert.deepEqual(plan.moduleCodes, expected, `${plan.code} modules drifted`)
      // Every code must map back to a label the client can render.
      for (const code of plan.moduleCodes) assert.ok(moduleLabels.has(code))
    }
  })

  it('needs no session and no cookie, because it is the public price list', async () => {
    const response = await request(app).get('/api/subscription/plans')

    assert.equal(response.status, 200)
    assert.equal(response.headers['set-cookie'], undefined, 'a public catalogue must not issue a session')
  })
})
