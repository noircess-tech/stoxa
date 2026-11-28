import { AppError } from '../../utils/AppError.js'
import { planCatalogue } from '../subscription/plan.catalog.js'

/**
 * Parses the plan selection a client sends after the plan and billing steps.
 *
 * The catalogue in plan.catalog.js is the single source of truth for which
 * codes are valid, so this validates against it rather than against a second
 * hand-written list that could drift from the prices the client was shown.
 *
 * `details.fields` is the same shape the client already renders for the
 * organisation form, so a rejected selection highlights the field that was
 * wrong instead of showing one opaque banner.
 */
const planCodes = planCatalogue.map((plan) => plan.code)
const billingCycles = ['MONTHLY', 'ANNUAL']

export function findPlan(planCode) {
  return planCatalogue.find((plan) => plan.code === planCode) ?? null
}

export function parsePlanSelection(body) {
  if (typeof body !== 'object' || body === null) {
    throw new AppError('INVALID_REQUEST', 'Send a JSON object with planCode and billingCycle.', 400)
  }

  const planCode = typeof body.planCode === 'string' ? body.planCode.trim().toUpperCase() : ''
  const billingCycle = typeof body.billingCycle === 'string' ? body.billingCycle.trim().toUpperCase() : ''

  const fields = {}

  if (!planCodes.includes(planCode)) {
    fields.planCode = 'Choose one of the available plans.'
  }
  if (!billingCycles.includes(billingCycle)) {
    fields.billingCycle = 'Choose monthly or annual billing.'
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, { details: fields })
  }

  return { planCode, billingCycle }
}

/**
 * The amount owed for one billing period, in minor units.
 *
 * Annual billing is the monthly price times twelve, less the discount the plan
 * declares, so the client never has to reproduce this arithmetic. Rounding is
 * applied once at the end: rounding the discount first would drift by a
 * shilling on prices that are not divisible by the basis points.
 *
 * Enterprise, annual: 3999900 * 12 * (10000 - 2000) / 10000 = 38399040.
 */
export function totalMinorFor(plan, billingCycle) {
  const monthly = plan.monthlyPriceMinor
  if (billingCycle !== 'ANNUAL') return monthly

  return Math.round((monthly * 12 * (10000 - plan.annualDiscountBps)) / 10000)
}

/**
 * The public view of a plan, without the internal fields the catalogue carries
 * for pricing. Deliberately the same shape GET /api/subscription/plans returns
 * so the client can reuse its existing validator.
 */
export function publicPlan(plan) {
  return {
    code: plan.code,
    name: plan.name,
    currency: plan.currency,
    monthlyPriceMinor: plan.monthlyPriceMinor,
    annualDiscountBps: plan.annualDiscountBps,
    includedUsers: plan.includedUsers,
  }
}
