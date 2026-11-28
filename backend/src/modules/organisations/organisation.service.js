import { conflict, forbidden, notFound } from '../../utils/AppError.js'
import * as repository from './organisation.repository.js'

/**
 * Registration is only valid from a SETUP session whose account has verified its
 * email. That ordering is the security property: an unverified account must not
 * be able to create a tenant, otherwise unverified signups can squat names.
 */
export function assertCanRegister(session) {
  if (session.kind !== 'SETUP') {
    throw forbidden('SESSION_SCOPE_INVALID', 'Your setup session has expired. Sign in again to continue.')
  }
  if (!session.account.emailVerifiedAt) {
    throw forbidden('EMAIL_NOT_VERIFIED', 'Verify your email before registering an organisation.')
  }
}

export async function register(session, details) {
  assertCanRegister(session)

  // A verified account can own more than one organisation in principle, but a
  // duplicate name under the same owner is almost always a double submit from a
  // retried request. Reject it explicitly instead of creating a second tenant.
  const existing = await repository.findOrganisationByNameAndOwner(details.name, session.account.id)
  if (existing) {
    throw conflict('ORGANISATION_ALREADY_EXISTS', 'You already registered an organisation with this name.')
  }

  const result = await repository.createOrganisationWithOwner(session.account.id, details, {
    actorAccountId: session.account.id,
    action: 'ORGANISATION_REGISTERED',
  })

  return {
    organisationId: result.organisation.id,
    membership: { role: result.membership.role, status: result.membership.status },
    onboarding: {
      nextStep: result.onboarding.nextStep,
      completedAt: result.onboarding.completedAt?.toISOString() ?? null,
    },
  }
}

export async function getOnboarding(accountId, organisationId) {
  const membership = await repository.findMembership(organisationId, accountId)
  if (!membership) {
    throw forbidden('ORGANISATION_ACCESS_DENIED', 'You do not have access to this organisation.')
  }
  if (membership.status !== 'ACTIVE') {
    throw forbidden('MEMBERSHIP_INACTIVE', 'Your access to this organisation is not active.')
  }

  const onboarding = await repository.findOnboarding(organisationId)
  if (!onboarding) {
    // Every organisation is created with a progress row; a missing one means the
    // record is inconsistent, not that the caller did anything wrong.
    throw notFound('ONBOARDING_NOT_FOUND', 'We could not load your onboarding progress.')
  }

  /**
   * `payment` must be present as a key even when there is no attempt.
   *
   * The client's resume logic distinguishes three states: no payment yet
   * (null), a valid attempt, and a malformed one it refuses to act on. Omitting
   * the key entirely reads as the third case, and the user is shown "We
   * couldn't confirm your saved payment status" on a perfectly healthy
   * organisation that had simply not paid yet.
   */
  const payment = await repository.findLatestPaymentSummary(organisationId)

  return {
    nextStep: onboarding.nextStep,
    completedAt: onboarding.completedAt?.toISOString() ?? null,
    payment: payment
      ? {
        paymentId: payment.id,
        method: payment.method,
        status: payment.status,
        amountMinor: payment.amountMinor,
        currency: payment.currency,
      }
      : null,
  }
}
