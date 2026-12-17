import { prisma } from '../../config/database.js'
import { billingHistory } from '../subscriptions/billing-history.service.js'
import { subscriptionView } from '../subscriptions/subscription-view.js'
import { getConfiguration } from '../subscriptions/configuration.service.js'
import { configurationCatalogue } from '../subscriptions/configuration.catalogue.js'
import { conflict, notFound } from '../../utils/AppError.js'
import * as repository from './organisation.repository.js'
import { findPlan, publicPlan, totalMinorFor } from './organisation.subscription.validation.js'
import { planCatalogue } from '../subscription/plan.catalog.js'
import { TRIAL_PLAN_CODE, TRIAL_TERMS_VERSION, assertCurrentOffer, trialOffer } from '../subscriptions/trial.catalogue.js'
import { renewalAmountMinor } from '../subscriptions/renewal-pricing.js'

/**
 * The plan and billing cycle chosen for an organisation.
 *
 * This exists so the selection survives a refresh, a sign-out, or a return the
 * next day. Until it did, the choice lived only in the client's memory, so a
 * returning user was sent back to the plan picker with nothing remembered.
 *
 * The status stays PENDING_PAYMENT. Recording a selection is not the same as
 * accepting money: only the payments module may move a subscription to ACTIVE,
 * and nothing in this file can.
 */

/**
 * The amount owed now, in minor units. Kept next to the shape it belongs to so a
 * caller cannot read `plan.monthlyPriceMinor` and quote the wrong figure for an
 * annual selection.
 */
function present(plan, billingCycle, status) {
  return {
    plan: publicPlan(plan),
    billingCycle,
    status,
    totalMinor: totalMinorFor(plan, billingCycle),
  }
}

export async function getSubscription(organisationId, { owner = false } = {}) {
  const subscription = await repository.findSubscription(organisationId)

  // A 200 carrying `{ subscription: null }` rather than a 404: "you have not
  // chosen yet" is a normal step in this flow, and a 404 would put an error in
  // front of a user who has done nothing wrong.
  if (!subscription) return { subscription: null }

  const plan = findPlan(subscription.plan.code)
  if (!plan) {
    // A subscription pointing at a code the catalogue no longer offers would
    // render as a blank checkout. Say so instead of returning half an object.
    throw notFound('PLAN_UNAVAILABLE', 'The plan on this subscription is no longer available.')
  }

  return { subscription: {
    ...present(plan, subscription.billingCycle, subscription.status),
    lifecycle: await billingProjection(organisationId, (await repository.findWorkspace(organisationId))?.subscription, owner),
    ...(owner ? { billing: await billingHistory(organisationId) } : {}),
    arrangement: subscription.arrangement,
    configurationStage: subscription.configurationVersion ? (await getConfiguration(organisationId)).configuration.stage : null,
    trialOffer: subscription.arrangement === 'TRIAL_PENDING' ? trialOffer() : null,
  } }
}

export async function setSubscription(organisationId, selection) {
  if (selection.configurationVersion && !configurationCatalogue().enabled) {
    throw conflict('CONFIGURATION_UNAVAILABLE', 'Expanded pricing awaits approved product settings.')
  }
  const current = await repository.findSubscription(organisationId)

  // Once money has been taken the plan stops being a preference. Allowing this
  // would let a client move an ACTIVE subscription to a cheaper plan without any
  // payment flow; a change of plan has to go through billing.
  if (current && ['ACTIVE', 'ACTIVE_TRIAL'].includes(current.status)) {
    throw conflict(
      'SUBSCRIPTION_LOCKED',
      'This subscription is already active. Contact support to change your plan.',
    )
  }

  const plan = findPlan(selection.planCode)
  const trial = selection.arrangement === 'ENTERPRISE_TRIAL'
  if (trial) {
    /**
     * The offer id is re-checked against the catalogue, not trusted.
     *
     * Without this a client could store a trial against terms that were never
     * offered -- an old offer id, or one from before the switch was turned off.
     * assertCurrentOffer throws when the trial is not currently available, so a
     * disabled trial cannot be saved by replaying a stale request.
     */
    assertCurrentOffer(selection.offerId)
    if (plan.code !== TRIAL_PLAN_CODE) {
      throw conflict('TRIAL_INELIGIBLE', 'The Enterprise trial is only offered on Enterprise.')
    }
  }

  const { subscription, onboarding } = await repository.saveSubscriptionSelection(
    organisationId,
    plan,
    selection.billingCycle,
    trial
      ? { arrangement: selection.arrangement, offerId: selection.offerId, termsVersion: TRIAL_TERMS_VERSION, configurationVersion: selection.configurationVersion }
      : { arrangement: 'PAID', configurationVersion: selection.configurationVersion },
  )

  return {
    organisationId,
    ...present(plan, subscription.billingCycle, subscription.status),
    /**
     * The arrangement is returned so the client can confirm what was stored.
     *
     * The client refuses a saved selection whose arrangement differs from the
     * one it sent, and that check is only meaningful if the server echoes the
     * field back. It previously omitted it, so a trial silently saved as PAID
     * passed validation and the mismatch surfaced much later, as the wrong price.
     */
    arrangement: subscription.arrangement,
    configurationStage: selection.configurationVersion ? (await getConfiguration(organisationId)).configuration.stage : null,
    trialOffer: trial ? trialOffer() : null,
    onboarding: {
      nextStep: onboarding.nextStep,
      completedAt: onboarding.completedAt?.toISOString() ?? null,
    },
  }
}

/**
 * Whether this organisation may start an Enterprise trial, and on what terms.
 *
 * Answers in the shape the checkout already parses: `eligible` plus an `offer`
 * carrying the current terms, or `eligible: false` with a reason worth showing.
 *
 * A 200 with `eligible: false` rather than an error, because "you have already
 * had a trial" is an answer to a question, not a failure of the request. The
 * checkout only renders a message for that case; a 4xx would surface as a
 * generic failure.
 *
 * The rules are the ones that cost money if skipped:
 *
 * - A trial must not be offered when the switch is off, or a deployment would
 *   hand out a calendar month of Enterprise by default.
 * - An organisation that is already a customer does not need a trial, and
 *   granting one would silently downgrade a paying subscription.
 * - One trial per organisation. Without this the trial is a renewable free
 *   subscription, which is not a trial.
 */
export async function getTrialOffer(organisationId) {
  const offer = trialOffer()
  if (!offer) return { eligible: false, reason: 'The Enterprise trial is not available at the moment.' }

  const subscription = await repository.findSubscription(organisationId)

  if (subscription?.status === 'ACTIVE' && subscription.arrangement !== 'ENTERPRISE_TRIAL') {
    return { eligible: false, reason: 'This organisation already has an active subscription.' }
  }

  /**
   * "Already used" means a trial actually ran, not one that was chosen.
   *
   * The test is the granted arrangement, never TRIAL_PENDING. Reading the
   * pending mark here is what turned Start Free Trial into a one-shot button:
   * selecting the trial wrote the same value this check refused, so the first
   * press disabled every later one.
   *
   * A running trial also has a trialEndsAt, which is set at activation and at
   * no other time. Requiring it keeps a half-written row from permanently
   * disqualifying an organisation that never got a trial.
   */
  if (subscription?.arrangement === 'ENTERPRISE_TRIAL' && subscription.trialEndsAt) {
    return { eligible: false, reason: 'This organisation has already used its Enterprise trial.' }
  }

  /**
   * The saved plan does not decide this; the catalogue does.
   *
   * This used to refuse whenever the stored subscription was not Enterprise,
   * which read the plan from an earlier onboarding step rather than the one the
   * customer had just clicked. A visitor who had saved Starter once was told
   * "the trial is only available on Enterprise" while Enterprise was the
   * selected plan on screen, with no way to satisfy the check -- choosing
   * Enterprise again only saves it later, on the billing step.
   *
   * Whether Enterprise is offered is a property of the catalogue, and a stale
   * saved plan is replaced by the selection this trial saves.
   */
  if (!planCatalogue.some((plan) => plan.code === TRIAL_PLAN_CODE)) {
    return { eligible: false, reason: 'Enterprise is not currently offered.' }
  }

  return { eligible: true, offer }
}

/**
 * The dashboard payload.
 *
 * The client refuses the whole workspace unless the plan name, status, billing
 * cycle, included users and module list are all present, so a subscription that
 * exists but is not fully described is reported as missing rather than returned
 * half-filled — a partial object would surface as "couldn't load the workspace"
 * with no clue why.
 */
export async function getWorkspace(organisationId, role) {
  const workspace = await repository.findWorkspace(organisationId)
  if (!workspace) {
    throw notFound('ORGANISATION_NOT_FOUND', 'We could not find that organisation.')
  }

  const subscription = workspace.subscription

  return {
    organisation: {
      id: workspace.id,
      publicId: workspace.publicId,
      tenantId: workspace.tenantId,
      name: workspace.name,
      type: workspace.type,
      industry: workspace.industry,
      countryCode: workspace.countryCode,
      businessEmail: workspace.businessEmail,
      businessPhone: workspace.businessPhone,
    },
    subscription: await billingProjection(organisationId, subscription, role === 'OWNER'),
    onboarding: { nextStep: workspace.onboarding?.nextStep ?? null },
    documentStorageAvailable: process.env.DOCUMENT_STORAGE_ENABLED === 'true' && ['OWNER','ADMIN'].includes(role) && Boolean(process.env.R2_ACCOUNT_ID && process.env.R2_ACCESS_KEY_ID && process.env.R2_SECRET_ACCESS_KEY && process.env.R2_PRIVATE_BUCKET),
  }
}

async function billingProjection(organisationId, subscription, owner) {
  const authorization = await prisma.billingAuthorization.findUnique({ where: { organisationId } })
  const autoRenewal = process.env.BILLING_AUTOMATIC_COLLECTION_ENABLED === 'true' && Boolean(authorization && !authorization.revokedAt)
  let upcomingAmountMinor = null
  try { upcomingAmountMinor = await renewalAmountMinor(prisma, subscription) }
  catch (error) { if (error.code !== 'RENEWAL_PRICE_REVIEW_REQUIRED') throw error }
  let view = subscriptionView(subscription, { owner, autoRenewal, upcomingAmountMinor })
  if (subscription?.arrangement === 'COMPLIMENTARY') {
    const grant = await prisma.complimentaryGrant.findUnique({ where: { organisationId } })
    if (!grant || grant.revokedAt || grant.expiresAt <= new Date()) {
      view = { ...view, status: grant?.revokedAt ? 'CANCELLED' : 'EXPIRED', accessGranted: false, moduleCodes: [], capacity: null }
    }
  }
  if (view && owner) {
    const history = await billingHistory(organisationId)
    view.notices = history.events.map(({ id, type, at }) => ({ id, type, at }))
    view.billingHistory = history.payments.map(p => ({ id: p.id, at: p.confirmedAt ?? p.createdAt,
      amountMinor: p.amountMinor, currency: p.currency, status: p.status === 'CONFIRMED' ? 'PAID' : p.status === 'FAILED' ? 'FAILED' : 'PENDING' }))
  }
  return view
}
