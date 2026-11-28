import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  findPlan,
  parsePlanSelection,
  publicPlan,
  totalMinorFor,
} from '../../src/modules/organisations/organisation.subscription.validation.js'
import { planCatalogue } from '../../src/modules/subscription/plan.catalog.js'

/**
 * These cover the arithmetic and validation only. They deliberately do not
 * touch the database, so they run without a generated Prisma client.
 */

describe('plan selection parsing', () => {
  it('accepts a catalogue plan and lower-cases input to the enum', () => {
    assert.deepEqual(parsePlanSelection({ planCode: 'growth', billingCycle: 'annual' }), {
      planCode: 'GROWTH',
      billingCycle: 'ANNUAL',
    })
  })

  it('rejects a plan code that is not in the catalogue', () => {
    assert.throws(
      () => parsePlanSelection({ planCode: 'PLATINUM', billingCycle: 'MONTHLY' }),
      (error) => error.status === 400 && error.code === 'VALIDATION_FAILED' && 'planCode' in error.details,
    )
  })

  it('rejects a billing cycle that is not monthly or annual', () => {
    assert.throws(
      () => parsePlanSelection({ planCode: 'STARTER', billingCycle: 'WEEKLY' }),
      (error) => error.status === 400 && 'billingCycle' in error.details,
    )
  })

  it('rejects a non-object body', () => {
    assert.throws(() => parsePlanSelection(null), (error) => error.code === 'INVALID_REQUEST')
  })
})

describe('billing totals', () => {
  it('charges one month for monthly billing', () => {
    for (const plan of planCatalogue) {
      assert.equal(totalMinorFor(plan, 'MONTHLY'), plan.monthlyPriceMinor)
    }
  })

  /**
   * The checkout screen showed KES 383,990.40 for Enterprise with annual
   * billing. That figure is reproduced here so a pricing change cannot silently
   * disagree with what a customer was quoted.
   */
  it('applies the annual discount across twelve months', () => {
    assert.equal(totalMinorFor(findPlan('ENTERPRISE'), 'ANNUAL'), 38399040)
    assert.equal(totalMinorFor(findPlan('STARTER'), 'ANNUAL'), 2879040)
  })

  it('never returns a fractional minor unit', () => {
    for (const plan of planCatalogue) {
      for (const cycle of ['MONTHLY', 'ANNUAL']) {
        assert.ok(Number.isSafeInteger(totalMinorFor(plan, cycle)))
      }
    }
  })
})

describe('public plan shape', () => {
  it('matches what the client validator accepts', () => {
    for (const plan of planCatalogue) {
      const shape = publicPlan(plan)
      assert.equal(shape.currency, 'KES')
      assert.ok(Number.isSafeInteger(shape.monthlyPriceMinor))
      assert.ok(shape.annualDiscountBps >= 0 && shape.annualDiscountBps <= 10000)
      assert.ok(Number.isSafeInteger(shape.includedUsers))
      assert.ok(!('moduleCodes' in shape), 'module list is not part of this view')
    }
  })
})

/**
 * The catalogue lives in code, but the rows it seeds are constrained by two
 * Prisma enums. A code that drifts out of either enum fails at insert time, in
 * production, on a path nobody exercises until a customer picks that plan. The
 * schema is read here so the check cannot drift from the migration.
 */
async function enumValues(name) {
  const { readFile } = await import('node:fs/promises')
  const schema = await readFile(new URL('../../prisma/schema.prisma', import.meta.url), 'utf8')
  const body = schema.match(new RegExp(`enum ${name} \\{([^}]*)\\}`))
  assert.ok(body, `enum ${name} should exist in the schema`)
  return body[1].split('\n').map((line) => line.trim()).filter(Boolean)
}

describe('catalogue agrees with the schema enums', () => {
  it('every plan code is a PlanCode value', async () => {
    const allowed = await enumValues('PlanCode')
    for (const plan of planCatalogue) {
      assert.ok(allowed.includes(plan.code), `${plan.code} is not in PlanCode`)
    }
  })

  it('every module code is a ModuleCode value', async () => {
    const allowed = await enumValues('ModuleCode')
    for (const plan of planCatalogue) {
      for (const code of plan.moduleCodes) {
        assert.ok(allowed.includes(code), `${plan.code} lists ${code}, which is not in ModuleCode`)
      }
    }
  })
})
