import { conflict } from '../../utils/AppError.js'
import { prisma } from '../../config/database.js'

/**
 * Creates the organisation, the OWNER membership and the onboarding record in a
 * single transaction.
 *
 * All three are required for a usable tenant: an organisation without a
 * membership can never be administered, and one without onboarding progress
 * cannot resume the setup flow. A partial write here would be unrecoverable
 * without manual SQL, so this deliberately never splits.
 */
export async function createOrganisationWithOwner(accountId, details, audit) {
  return prisma.$transaction(async (tx) => {
    // Serialize registration per verified account, including concurrent double submission.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${accountId}, 0))::text`
    const owned = await tx.organisationMembership.findFirst({
      where: { accountId, role: 'OWNER', status: 'ACTIVE' },
      select: { id: true, publicId: true, role: true, status: true, organisation: { select: { id: true, publicId: true, tenantId: true, name: true, onboarding: true } } },
    })
    if (owned) {
      if (owned.organisation.name !== details.name) throw conflict('ORGANISATION_ALREADY_EXISTS', 'Resume your existing organisation.')
      return { organisation: owned.organisation, membership: owned, onboarding: owned.organisation.onboarding }
    }
    const organisation = await tx.organisation.create({
      data: {
        name: details.name,
        type: details.type,
        industry: details.industry,
        countryCode: details.countryCode,
        businessEmail: details.businessEmail,
        businessPhone: details.businessPhone,
        businessAddress: details.businessAddress,
        registrationNumber: details.registrationNumber,
        taxIdentificationNumber: details.taxIdentificationNumber,
        defaultCurrency: 'KES',
      },
      select: { id: true, publicId: true, tenantId: true },
    })

    const membership = await tx.organisationMembership.create({
      data: {
        organisationId: organisation.id,
        accountId,
        role: 'OWNER',
        status: 'ACTIVE',
      },
      select: { id: true, publicId: true, role: true, status: true },
    })

    const onboarding = await tx.onboardingProgress.create({
      data: { organisationId: organisation.id, nextStep: 'CHOOSE_PLAN' },
      select: { nextStep: true, completedAt: true },
    })

    await tx.auditEvent.create({
      data: {
        actorAccountId: audit.actorAccountId,
        organisationId: organisation.id,
        portal: 'ORGANISATION',
        action: audit.action,
      },
    })

    return { organisation: organisation, membership, onboarding }
  })
}

export function findMembership(organisationId, accountId) {
  return prisma.organisationMembership.findUnique({
    where: { organisationId_accountId: { organisationId, accountId } },
    select: { id: true, publicId: true, role: true, status: true },
  })
}

export function findOnboarding(organisationId) {
  return prisma.onboardingProgress.findUnique({
    where: { organisationId },
    select: { nextStep: true, completedAt: true, updatedAt: true },
  })
}

export function findOrganisationByNameAndOwner(name, accountId) {
  return prisma.organisation.findFirst({
    where: { name, memberships: { some: { accountId, role: 'OWNER' } } },
    select: { id: true },
  })
}

/**
 * Reads the subscription a client has already chosen, including the plan the
 * catalogue is keyed by. Null when the plan step has not been completed yet,
 * which the client treats as "start from the plan picker".
 */
export function findSubscription(organisationId) {
  return prisma.subscription.findUnique({
    where: { organisationId },
    select: {
      billingCycle: true,
      configurationVersion: true,
      status: true,
      // Needed to answer trial eligibility: a subscription that is already a
      // trial means the organisation has had one, and an active one means it is
      // already a customer.
      arrangement: true,
      trialEndsAt: true,
      plan: { select: { code: true } },
    },
  })
}

/**
 * Makes the catalogue plan exist as a row before anything references it.
 *
 * `Subscription.planId` is a foreign key into `SubscriptionPlan`, but the price
 * list is defined in code (subscription/plan.catalog.js) and the table is never
 * populated by a migration. Without this, every selection would fail on the
 * foreign key against a database nobody had seeded.
 *
 * `update: {}` on purpose: an existing row is left exactly as it is, so if the
 * table has ever been edited by hand that edit survives. Only a missing row is
 * written, and what gets written is the catalogue the client was shown.
 */
function ensurePlan(tx, plan) {
  return tx.subscriptionPlan.upsert({
    where: { code: plan.code },
    create: {
      code: plan.code,
      name: plan.name,
      currency: plan.currency,
      monthlyPriceMinor: plan.monthlyPriceMinor,
      annualDiscountBps: plan.annualDiscountBps,
      includedUsers: plan.includedUsers,
      moduleCodes: plan.moduleCodes,
      publishedAt: new Date(),
    },
    update: {},
    select: { id: true },
  })
}

/**
 * Records the plan and billing cycle, and moves onboarding to the payment step.
 *
 * One transaction, because a saved subscription whose onboarding record still
 * points at the plan picker would send a returning user round the loop again —
 * exactly the bug this endpoint exists to fix.
 *
 * `upsert`, not `create`: `organisationId` is unique, so a retried request after
 * a dropped response would otherwise fail on the constraint with an error the
 * user cannot act on. `status` is never written on update, so saving a selection
 * cannot reset a subscription that is already active — the service refuses that
 * case before it gets here.
 */
export function saveSubscriptionSelection(organisationId, plan, billingCycle, selection = {}) {
  /**
   * Choosing a trial and being on one are different arrangements.
   *
   * The value written here is TRIAL_PENDING, never ENTERPRISE_TRIAL. Writing the
   * latter meant a selection granted access that no card had paid for, and it
   * made the eligibility check refuse the trial being started -- it read the
   * same value as "this organisation has already used its trial". ENTERPRISE_TRIAL
   * is now set only when a verified payment activates the trial.
   */
  const arrangement = selection.arrangement === 'ENTERPRISE_TRIAL' ? 'TRIAL_PENDING' : (selection.arrangement ?? 'PAID')
  const pendingTrial = arrangement === 'TRIAL_PENDING'
  const trialOfferId = pendingTrial ? selection.offerId : null

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organisationId}, 0))::text`
    const current = await tx.subscription.findUnique({ where: { organisationId }, select: { id: true, status: true, billingCycle: true, arrangement: true, configurationVersion: true, plan: { select: { code: true } } } })
    if (current) {
      const payment = await tx.paymentAttempt.findFirst({ where: { subscriptionId: current.id, status: { in: ['PENDING', 'CONFIRMED'] } }, select: { id: true } })
      if (current.status !== 'PENDING_PAYMENT' || payment) throw conflict('SUBSCRIPTION_LOCKED', 'Check the saved payment before changing the subscription.')
    }
    if (current && (current.plan.code !== plan.code || current.billingCycle !== billingCycle ||
        current.arrangement !== arrangement || current.configurationVersion !== (selection.configurationVersion ?? null))) {
      await tx.subscriptionConfiguration.deleteMany({ where: { organisationId } })
    }
    const planRow = await ensurePlan(tx, plan)

    const subscription = await tx.subscription.upsert({
      where: { organisationId },
      create: {
        organisationId,
        planId: planRow.id,
        billingCycle,
        configurationVersion: selection.configurationVersion ?? null,
        status: 'PENDING_PAYMENT',
        arrangement,
        trialOfferId,
      },
      /**
       * The arrangement is written on update as well as create.
       *
       * A returning customer who already saved a paid selection and then takes
       * the trial would otherwise keep PAID, and the checkout would price the
       * trial as a subscription. Clearing the trial columns on the way back to
       * PAID matters for the same reason in reverse: a stale trialOfferId next
       * to arrangement PAID describes an agreement that no longer exists.
       */
      update: {
        planId: planRow.id,
        billingCycle,
        configurationVersion: selection.configurationVersion ?? null,
        arrangement,
        trialOfferId,
        trialTermsVersion: pendingTrial ? selection.termsVersion ?? null : null,
      },
      select: {
        billingCycle: true, status: true, arrangement: true, trialOfferId: true,
        trialTermsVersion: true, trialEndsAt: true,
      },
    })

    const onboarding = await tx.onboardingProgress.update({
      where: { organisationId },
      data: { nextStep: 'COMPLETE_PAYMENT' },
      select: { nextStep: true, completedAt: true },
    })

    return { subscription, onboarding }
  })
}

/**
 * Makes sure the catalogue plan has a row, outside any surrounding transaction.
 *
 * The payments module needs the plan id before it can create a subscription, and
 * it is not already inside a transaction of its own. Exporting a wrapper here
 * rather than duplicating the upsert keeps one definition of "what a seeded plan
 * looks like" — two copies would drift the moment pricing changes.
 */
export function ensurePlanRow(plan) {
  return prisma.$transaction((tx) => ensurePlan(tx, plan))
}

/**
 * Everything the dashboard shows, in one read.
 *
 * The client validates that the returned organisation id matches the one it
 * asked for, so this returns the organisation row itself rather than a summary
 * built from the membership — the ids have to be the same value.
 */
export function findWorkspace(organisationId) {
  return prisma.organisation.findUnique({
    where: { id: organisationId },
    select: {
      id: true,
      publicId: true,
      tenantId: true,
      name: true,
      type: true,
      industry: true,
      countryCode: true,
      businessEmail: true,
      businessPhone: true,
      onboarding: { select: { nextStep: true } },
      subscription: {
        select: {
          status: true,
          configurationVersion: true,
          activationPaymentId: true,
          verificationPaymentId: true,
          effectiveEntitlements: true,
          recurringAmountMinor: true,
          arrangement: true,
          trialEndsAt: true,
          trialCancelledAt: true,
          renewalCancelledAt: true,
          currentPeriodStart: true,
          currentPeriodEnd: true,
          billingCycle: true,
          plan: {
            select: {
              name: true,
              includedUsers: true,
              moduleCodes: true,
            },
          },
        },
      },
    },
  })
}

/**
 * The organisation's most recent payment attempt, for resume.
 *
 * Only what the client needs to decide where to send the user — the payment id
 * and its status. The full attempt, including provider material, stays behind
 * the payments endpoints so a resume read cannot leak an access code.
 *
 * Returns null when the organisation has never started a payment, which the
 * client treats as "go to checkout" rather than as an error.
 */
export function findLatestPaymentSummary(organisationId) {
  return prisma.paymentAttempt
    .findFirst({
      where: { subscription: { organisationId } },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        method: true,
        status: true,
        amountMinor: true,
        currency: true,
      },
    })
    .then((row) => row ?? null)
}
