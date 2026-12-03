import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  findPlan,
  parsePlanSelection,
  publicPlan,
  totalMinorFor,
} from '../../src/modules/organisations/organisation.subscription.validation.js'
import { planCatalogue } from '../../src/modules/subscription/plan.catalog.js'
import { TRIAL_TERMS_VERSION } from '../../src/modules/subscriptions/trial.catalogue.js'

const currentTrialOfferId = `enterprise-trial-${TRIAL_TERMS_VERSION}`

/**
 * These cover the arithmetic and validation only. They deliberately do not
 * touch the database, so they run without a generated Prisma client.
 */

describe('plan selection parsing', () => {
  it('accepts a catalogue plan and lower-cases input to the enum', () => {
    assert.deepEqual(parsePlanSelection({ planCode: 'growth', billingCycle: 'annual' }), {
      planCode: 'GROWTH',
      billingCycle: 'ANNUAL',
      arrangement: 'PAID',
    })
  })

  /**
   * The trial used to be accepted and then quietly turned into a paid
   * selection: this function kept only planCode and billingCycle, so the
   * arrangement the client sent was dropped and the checkout priced five months
   * of Enterprise as a subscription instead of the three shillings it charges to
   * verify the card.
   */
  it('keeps the trial arrangement and the offer it was quoted', () => {
    assert.deepEqual(
      parsePlanSelection({ planCode: 'ENTERPRISE', billingCycle: 'ANNUAL', arrangement: 'enterprise_trial', offerId: currentTrialOfferId }),
      { planCode: 'ENTERPRISE', billingCycle: 'ANNUAL', arrangement: 'ENTERPRISE_TRIAL', offerId: currentTrialOfferId },
    )
  })

  it('rejects a trial that names no offer', () => {
    assert.throws(
      () => parsePlanSelection({ planCode: 'ENTERPRISE', billingCycle: 'MONTHLY', arrangement: 'ENTERPRISE_TRIAL' }),
      (error) => error.status === 400 && 'offerId' in error.details,
    )
  })

  it('refuses a complimentary arrangement from a customer', () => {
    assert.throws(
      () => parsePlanSelection({ planCode: 'ENTERPRISE', billingCycle: 'MONTHLY', arrangement: 'COMPLIMENTARY' }),
      (error) => error.status === 400 && 'arrangement' in error.details,
      'complimentary access is granted by an administrator, never requested by a client',
    )
  })

  it('ignores an offer id on a paid selection', () => {
    assert.deepEqual(
      parsePlanSelection({ planCode: 'GROWTH', billingCycle: 'MONTHLY', arrangement: 'PAID', offerId: currentTrialOfferId }),
      { planCode: 'GROWTH', billingCycle: 'MONTHLY', arrangement: 'PAID' },
      'a stale offer on a paid plan must not be carried into the saved row',
    )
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
