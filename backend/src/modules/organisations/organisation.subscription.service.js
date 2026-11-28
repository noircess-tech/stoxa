import { conflict, notFound } from '../../utils/AppError.js'
import * as repository from './organisation.repository.js'
import { findPlan, publicPlan, totalMinorFor } from './organisation.subscription.validation.js'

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

export async function getSubscription(organisationId) {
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

  return { subscription: present(plan, subscription.billingCycle, subscription.status) }
}

export async function setSubscription(organisationId, selection) {
  const current = await repository.findSubscription(organisationId)

  // Once money has been taken the plan stops being a preference. Allowing this
  // would let a client move an ACTIVE subscription to a cheaper plan without any
  // payment flow; a change of plan has to go through billing.
  if (current && current.status === 'ACTIVE') {
    throw conflict(
      'SUBSCRIPTION_LOCKED',
      'This subscription is already active. Contact support to change your plan.',
    )
  }

  const plan = findPlan(selection.planCode)
  const { subscription, onboarding } = await repository.saveSubscriptionSelection(
    organisationId,
    plan,
    selection.billingCycle,
  )

  return {
    organisationId,
    ...present(plan, subscription.billingCycle, subscription.status),
    onboarding: {
      nextStep: onboarding.nextStep,
      completedAt: onboarding.completedAt?.toISOString() ?? null,
    },
  }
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
export async function getWorkspace(organisationId) {
  const workspace = await repository.findWorkspace(organisationId)
  if (!workspace) {
    throw notFound('ORGANISATION_NOT_FOUND', 'We could not find that organisation.')
  }

  const subscription = workspace.subscription

  return {
    organisation: {
      id: workspace.id,
      name: workspace.name,
      type: workspace.type,
      industry: workspace.industry,
      countryCode: workspace.countryCode,
      businessEmail: workspace.businessEmail,
      businessPhone: workspace.businessPhone,
    },
    subscription: subscription
      ? {
        planName: subscription.plan.name,
        status: subscription.status,
        billingCycle: subscription.billingCycle,
        includedUsers: subscription.plan.includedUsers,
        moduleCodes: subscription.plan.moduleCodes,
      }
      : null,
    onboarding: { nextStep: workspace.onboarding?.nextStep ?? null },
  }
}
