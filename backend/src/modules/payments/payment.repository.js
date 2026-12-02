import { prisma } from '../../config/database.js'

const paymentSelect = {
  id: true,
  subscriptionId: true,
  method: true,
  status: true,
  amountMinor: true,
  currency: true,
  idempotencyKey: true,
  // Needed by present() to tell a trial verification from a sale -- without it
  // the browser cannot decide whether a non-zero trial charge is real.
  arrangement: true,
  providerReference: true,
  confirmedAt: true,
  createdAt: true,
  expiresAt: true,
  accessCode: true,
  checkoutUrl: true,
  bankName: true,
  bankAccountName: true,
  bankAccountNumber: true,
  bankNarration: true,
  failureReason: true,
  lastCheckedAt: true,
  /**
   * Whether the trial was actually granted.
   *
   * The status of a verification charge is not the same as the state of the
   * trial it paid for: the charge can confirm while activation fails, and
   * present() has to tell those apart or it reports access that does not exist.
   */
  subscription: { select: { arrangement: true, trialEndsAt: true } },
}

/**
 * The organisation's subscription, created on demand.
 *
 * A payment has to hang off a subscription, but a customer can reach checkout
 * without having pressed the plan step's save — a refresh between steps is
 * enough. Rather than reject them with an error they cannot act on, the row is
 * created here from the same catalogue the quote used.
 */
export function ensureSubscription(organisationId, planRowId, billingCycle) {
  return prisma.subscription.upsert({
    where: { organisationId },
    create: { organisationId, planId: planRowId, billingCycle, status: 'PENDING_PAYMENT' },
    // A pending subscription follows the selection being paid for. An ACTIVE one
    // is never rewritten here; the service refuses that case before this runs.
    update: { planId: planRowId, billingCycle },
    select: { id: true, status: true, organisationId: true },
  })
}

/**
 * Reads an attempt by its idempotency key before creating a new one.
 *
 * This is the duplicate-charge guard. The unique constraint on
 * (subscriptionId, idempotencyKey) makes it airtight, but the lookup is what
 * lets a retry return the original attempt instead of surfacing a constraint
 * error to a customer who simply double-tapped.
 */
export function findAttemptByIdempotencyKey(subscriptionId, idempotencyKey) {
  return prisma.paymentAttempt.findUnique({
    where: { subscriptionId_idempotencyKey: { subscriptionId, idempotencyKey } },
    select: paymentSelect,
  })
}

export function createAttempt(data) {
  return prisma.paymentAttempt.create({ data, select: paymentSelect })
}

export function findAttempt(paymentId) {
  return prisma.paymentAttempt.findUnique({
    where: { id: paymentId },
    select: paymentSelect,
  })
}

/**
 * The attempt and the organisation that owns it, in one read.
 *
 * Authorisation needs both: the id in the URL is never trusted on its own, so
 * the organisation id is compared against the caller's membership before
 * anything is returned.
 */
export function findAttemptWithOrganisation(paymentId) {
  return prisma.paymentAttempt.findUnique({
    where: { id: paymentId },
    select: {
      ...paymentSelect,
      subscription: { select: { organisationId: true, billingCycle: true, arrangement: true, trialEndsAt: true } },
    },
  }).then((row) => row && { ...row, billingCycle: row.subscription?.billingCycle ?? null })
}

export function markAttemptConfirmed(paymentId, confirmedAt) {
  return prisma.paymentAttempt.update({
    where: { id: paymentId },
    data: { status: 'CONFIRMED', confirmedAt },
    select: paymentSelect,
  })
}

export function markAttemptFailed(paymentId, reason) {
  return prisma.paymentAttempt.update({
    where: { id: paymentId },
    data: { status: 'FAILED', failureReason: reason },
    select: paymentSelect,
  })
}

export function markAttemptExpired(paymentId) {
  return prisma.paymentAttempt.update({
    where: { id: paymentId },
    data: { status: 'EXPIRED' },
    select: paymentSelect,
  })
}

/**
 * The most recent attempt for a subscription, so a returning customer resumes
 * at the payment step rather than being asked to choose a plan again.
 */
export function findLatestAttempt(subscriptionId) {
  return prisma.paymentAttempt.findFirst({
    where: { subscriptionId },
    orderBy: { createdAt: 'desc' },
    select: paymentSelect,
  })
}

export function findSubscriptionByOrganisation(organisationId) {
  return prisma.subscription.findUnique({
    where: { organisationId },
    select: {
      id: true,
      status: true,
      billingCycle: true,
      plan: { select: { code: true } },
    },
  })
}

/**
 * Grants the Enterprise trial a verified card payment paid for.
 *
 * Separate from activateSubscription because it is a different outcome, not a
 * variant of one. A paid subscription becomes ACTIVE and runs until it is
 * cancelled; a trial becomes ACTIVE_TRIAL, ends on a date fixed at this moment,
 * and remembers the attempt that earned it. Folding the two together would have
 * made a KES 50.00 verification indistinguishable from a 39,999 shilling sale in
 * the one table billing reads.
 *
 * `trialEndsAt` is computed by the caller from the terms the customer accepted,
 * not here: the number of months is a property of the offer, and reading it at
 * the point of the write would silently extend an old trial onto new terms.
 *
 * Written as one transaction, and the onboarding step moves with it -- a granted
 * trial whose onboarding still says COMPLETE_PAYMENT sends the customer back to
 * a payment screen for access they already have.
 */
export function activateTrial(subscriptionId, { trialEndsAt, trialOfferId, trialTermsVersion, verificationPaymentId }) {
  return prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.update({
      where: { id: subscriptionId },
      data: {
        arrangement: 'ENTERPRISE_TRIAL',
        status: 'ACTIVE_TRIAL',
        trialOfferId,
        trialTermsVersion,
        trialEndsAt,
        verificationPaymentId,
        currentPeriodStart: new Date(),
        currentPeriodEnd: trialEndsAt,
      },
      select: { id: true, organisationId: true, status: true, arrangement: true, trialEndsAt: true },
    })

    await tx.onboardingProgress.update({
      where: { organisationId: subscription.organisationId },
      data: { nextStep: 'COMPLETE', completedAt: new Date() },
      select: { nextStep: true },
    })

    return subscription
  })
}

/**
 * Activation after a verified payment.
 *
 * One transaction: a subscription marked ACTIVE whose onboarding still sits at
 * the payment step would show an active workspace behind a "finish payment"
 * banner. The period start is recorded from the confirmation, not from now, so
 * a delayed webhook cannot move the billing anniversary.
 */
export function activateSubscription(subscriptionId, { periodStart, periodEnd }) {
  return prisma.$transaction(async (tx) => {
    const subscription = await tx.subscription.update({
      where: { id: subscriptionId },
      data: {
        status: 'ACTIVE',
        currentPeriodStart: periodStart,
        currentPeriodEnd: periodEnd,
      },
      select: { id: true, organisationId: true, status: true },
    })

    await tx.onboardingProgress.update({
      where: { organisationId: subscription.organisationId },
      data: { nextStep: 'COMPLETE', completedAt: new Date() },
      select: { nextStep: true },
    })

    return subscription
  })
}

/**
 * Stores the provider material a pending attempt needs to render in the browser.
 *
 * Written after the provider call rather than before: the access code and URL
 * only exist once Paystack has answered, and inventing placeholders would leave
 * a row that looks payable but is not.
 */
export function attachProviderMaterial(paymentId, { accessCode, checkoutUrl }) {
  return prisma.paymentAttempt.update({
    where: { id: paymentId },
    data: { accessCode, checkoutUrl },
    select: paymentSelect,
  })
}

/**
 * Finds an attempt by the reference the provider knows it by.
 *
 * Scoped by providerReference, which is unique per method, so a webhook carrying
 * someone else's reference cannot touch an unrelated attempt.
 */
export function findAttemptByProviderReference(providerReference) {
  if (typeof providerReference !== 'string' || providerReference === '') return Promise.resolve(null)

  return prisma.paymentAttempt
    .findFirst({
      where: { providerReference },
      select: {
        ...paymentSelect,
        subscriptionId: true,
        // Same shape as findAttemptWithOrganisation, so webhook and status page
        // hand `reconcile` identical input. A missing billingCycle here would
        // quietly turn an annual payment into a one-month period.
        subscription: { select: { organisationId: true, billingCycle: true, arrangement: true, trialEndsAt: true } },
      },
    })
    // Optional now: a trial verification charges the card before any
    // subscription exists, so there is no billing cycle to read yet.
    .then((row) => row && { ...row, billingCycle: row.subscription?.billingCycle ?? null })
}

/**
 * Records that the provider was just asked about this attempt.
 *
 * Written after a reconciliation, whatever the answer. A failed provider call
 * still counts: retrying it on the very next poll is what produces a burst.
 */
export function touchAttemptChecked(paymentId) {
  return prisma.paymentAttempt
    .update({ where: { id: paymentId }, data: { lastCheckedAt: new Date() }, select: { id: true } })
    .catch(() => null)
}

export function attachBankTransferMaterial(paymentId, material) {
  return prisma.paymentAttempt.update({
    where: { id: paymentId }, data: material, select: paymentSelect,
  })
}
