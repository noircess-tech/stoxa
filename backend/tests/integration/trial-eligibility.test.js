import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * Trial eligibility decides who gets one calendar month of Enterprise for free, so the
 * rules are the expensive part of this feature.
 *
 * Asserted against the source rather than by calling the function: it reads a
 * subscription through Prisma, which needs a database this suite does not have.
 * What can be checked here is that each refusal exists and refuses for the right
 * reason -- the logic that would otherwise be discovered in production, by
 * handing out a second trial or downgrading a paying customer.
 */
const source = await readFile(
  new URL('../../src/modules/organisations/organisation.subscription.service.js', import.meta.url),
  'utf8',
)
const service = source.slice(source.indexOf('export async function getTrialOffer'))

describe('trial eligibility', () => {
  it('refuses everything when the switch is off', () => {
    assert.match(service, /const offer = trialOffer\(\)\s*\n\s*if \(!offer\)/,
      'the offer must be checked before the subscription, so a disabled trial cannot be granted')
  })

  it('never downgrades a paying customer', () => {
    // An ACTIVE paid subscription that is handed a trial becomes a free one.
    assert.match(service, /status === 'ACTIVE' && subscription\.arrangement !== 'ENTERPRISE_TRIAL'/,
      'an active paid subscription must be excluded')
    assert.match(service, /already has an active subscription/)
  })

  it('allows one trial per organisation', () => {
    assert.match(service, /subscription\?\.arrangement === 'ENTERPRISE_TRIAL'/,
      "an organisation that has already had a trial must be excluded")
    assert.match(service, /already used its Enterprise trial/)
  })

  /**
   * A Starter or Growth selection must not reach the Enterprise trial -- but the
   * place that enforces it is the grant, not the question.
   *
   * This assertion used to read `subscription.plan.code !== TRIAL_PLAN_CODE`
   * against the organisation's saved row. That looked like the same rule and was
   * not: it asked whether the customer had *already saved* Enterprise, which
   * cannot happen on the plan page, because choosing a plan is only persisted on
   * the billing step. Anyone whose onboarding had saved another plan was locked
   * out of the trial with no way to satisfy the check.
   */
  it('grants the trial only on Enterprise', async () => {
    const grants = await readFile(
      new URL('../../src/modules/organisations/organisation.subscription.service.js', import.meta.url), 'utf8')
    const setter = grants.slice(grants.indexOf('export async function setSubscription'))
    assert.match(setter, /plan\.code !== TRIAL_PLAN_CODE/,
      'the grant is where a Starter or Growth selection is refused')
  })

  /**
   * Choosing a trial must not spend it.
   *
   * Selecting the trial wrote the same value this check refused as "already
   * used", so the first press of Start Free Trial permanently disabled the
   * button. The granted arrangement is what counts, and it is only written when
   * a verified charge activates the trial.
   */
  it('does not count a chosen trial as a used one', () => {
    assert.match(service, /arrangement === 'ENTERPRISE_TRIAL' && subscription\.trialEndsAt/,
      'only a granted trial, which has an end date, counts as used')
    assert.doesNotMatch(service, /subscription\?\.arrangement === 'ENTERPRISE_TRIAL'\)\s*\{\s*\n\s*return \{ eligible: false/,
      'the pending mark must not refuse eligibility')
  })

  it('answers ineligibility with a reason, not an error', () => {
    // A 4xx would surface in the checkout as a generic failure. "You already had
    // a trial" is an answer to a question the checkout asked.
    const reasons = service.match(/eligible: false, reason:/g) ?? []
    assert.ok(reasons.length >= 3, 'each refusal must carry a reason the checkout can show')
    // Scoped to this function: the module's imports mention conflict and
    // notFound for other exports, which are not this function's business.
    assert.doesNotMatch(service.slice(0, service.indexOf('export async function getWorkspace')),
      /throw (conflict|notFound)/, 'ineligibility is not an exception')
  })

  it('returns the offer the checkout parses', () => {
    assert.match(service, /return \{ eligible: true, offer \}/,
      'the checkout validates the offer with parseTrialOffer and discards anything it cannot read')
  })
})

describe('trial entry point', () => {
  it('is mounted where the checkout calls it', async () => {
    const routes = await readFile(
      new URL('../../src/modules/organisations/organisation.routes.js', import.meta.url), 'utf8')
    // The checkout calls /api/organisations/:id/subscription/trial. Until this
    // route existed the call was a 404 and the trial could not be reached at
    // all, however correct the rest of the flow was.
    assert.match(routes, /'\/:organisationId\/subscription\/trial'/)
    assert.match(routes, /controller\.getTrialOffer/)
  })

  /**
   * The saved plan is not the selected plan.
   *
   * Eligibility used to refuse whenever the stored subscription was not
   * Enterprise, reading a plan saved during an earlier step instead of the one
   * just clicked. A customer who had saved Starter was told "the trial is only
   * available on Enterprise" while Enterprise was selected on screen.
   */
  it('does not consult the plan already saved against the organisation', () => {
    assert.doesNotMatch(service, /subscription\.plan\.code !== TRIAL_PLAN_CODE/,
      'a stale saved plan must not block a trial the customer is selecting now')
  })

  it('still refuses when Enterprise is missing from the catalogue', () => {
    assert.match(service, /planCatalogue\.some\(\(plan\) => plan\.code === TRIAL_PLAN_CODE\)/,
      'the trial must not be offered on a plan the catalogue does not carry')
  })

  it('is readable by any member, since it costs nothing to ask', async () => {
    const routes = await readFile(
      new URL('../../src/modules/organisations/organisation.routes.js', import.meta.url), 'utf8')
    const block = routes.slice(routes.indexOf("'/:organisationId/subscription/trial'"))
    const declaration = block.slice(0, block.indexOf(')'))
    assert.doesNotMatch(declaration, /requireRole/,
      'eligibility is a read; the OWNER gate belongs on starting the checkout')
  })
})
