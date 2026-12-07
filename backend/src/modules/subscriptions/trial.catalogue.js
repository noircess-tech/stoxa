import { AppError } from '../../utils/AppError.js'
import {
  enterpriseTrialDurationMonths,
  enterpriseTrialTermsVersion,
  trialVerificationAmountMinor,
} from '../../../../shared/onboarding/trial.mjs'

/**
 * The Enterprise trial offering.
 *
 * The browser already renders this contract, so the shape here is not a design
 * choice: `parseTrialOffer` in the frontend rejects an offer unless it carries
 * exactly these fields. Anything renamed here disappears from the checkout with
 * no error to explain why.
 *
 * Terms are versioned rather than edited. A customer who consented to
 * "2026-11" agreed to what that version said, so changing the wording has to
 * create a new version, or the consent already recorded becomes a claim about a
 * document that no longer exists.
 */
export const TRIAL_PLAN_CODE = 'ENTERPRISE'
export const TRIAL_DURATION_MONTHS = enterpriseTrialDurationMonths
export const TRIAL_DISCOUNT_BPS = 10_000
export const TRIAL_TERMS_VERSION = enterpriseTrialTermsVersion

/**
 * The amount charged to verify the selected payment method, in minor units.
 *
 * STOXA's approved verification charge is KES 50.00 for every supported
 * method. This is a product rule, not Paystack's minimum transaction amount.
 * A zero-amount charge cannot verify that the chosen method can pay.
 *
 * Refunds are currently handled manually from Paystack. Do not report a
 * completed refund until the provider confirms it.
 */
export const TRIAL_VERIFICATION_AMOUNT_MINOR = trialVerificationAmountMinor

const terms = {
  version: TRIAL_TERMS_VERSION,
  trial: `Enterprise is free for ${TRIAL_DURATION_MONTHS} calendar month. We charge KES 50.00 through your chosen payment method for verification and issue a refund after confirmation. Refund processing may take time.`,
  renewal: 'After the trial, the selected Enterprise billing price applies. Card renewal may be collected automatically only with a reusable authorization and consent. M-PESA, M-PESA Till and PesaLink require a new manual payment.',
  cancellation: 'Cancel before the trial ends to avoid a subscription charge. The verification refund is handled separately.',
}

/**
 * Whether trials are offered at all.
 *
 * Off by default. A trial grants one calendar month of Enterprise, so it must be
 * switched on deliberately rather than by deploying. The same switch is what
 * withdraws the offer: turning it off stops new trials without touching the
 * ones already running, which is revoked separately.
 */
export function trialEnabled() {
  // Read from the environment directly rather than importing the config
  // module: env.js refuses to load without a database URL, and a rule about
  // which terms are offered has nothing to do with a database connection.
  return process.env.ENTERPRISE_TRIAL_ENABLED === 'true'
}

/**
 * The offer as the checkout receives it.
 *
 * A fixed id, not a random one: the offer describes a standing set of terms,
 * and a fresh id per request would make every quote look like a different
 * agreement. `quoteId` is what distinguishes one acceptance from another.
 */
export function trialOffer() {
  if (!trialEnabled()) return null

  return {
    offerId: `enterprise-trial-${TRIAL_TERMS_VERSION}`,
    planCode: TRIAL_PLAN_CODE,
    currency: 'KES',
    durationMonths: TRIAL_DURATION_MONTHS,
    discountBps: TRIAL_DISCOUNT_BPS,
    subscriptionAmountMinor: 0,
    terms: { ...terms },
  }
}

/**
 * Validates the offer a client claims to be accepting.
 *
 * The client is not trusted to have shown the current terms: it may have held
 * the page open across a wording change. Comparing against the live offer means
 * a stale page is refused rather than consented to terms it never displayed.
 */
export function assertCurrentOffer(offerId) {
  const current = trialOffer()
  if (!current || offerId !== current.offerId) {
    throw new AppError(
      'TRIAL_INELIGIBLE',
      'This organisation is no longer eligible for an Enterprise trial.',
      409,
    )
  }
  return current
}

/**
 * When a trial granted now would end.
 *
 * Set by calendar months because the terms are expressed in months. Clamp
 * dates at month end, so a January 31 start ends on February 28 or 29 rather
 * than overflowing into March. Preserve the start time in UTC.
 */
export function trialEndsAtFrom(start) {
  const endsAt = new Date(start)
  if (Number.isNaN(endsAt.getTime())) throw new RangeError('A valid trial start date is required.')
  const year = endsAt.getUTCFullYear()
  const month = endsAt.getUTCMonth() + TRIAL_DURATION_MONTHS
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate()
  endsAt.setUTCFullYear(year, month, Math.min(endsAt.getUTCDate(), lastDay))
  return endsAt
}

/**
 * The quote a trial checkout receives.
 *
 * Lives here rather than beside the paid quote so it can be exercised without
 * a database. The service that serves it pulls in the Prisma client, which
 * makes a pricing rule untestable in isolation -- and pricing rules are exactly
 * what should be tested in isolation.
 *
 * `methods` is passed in rather than computed because merchant configuration
 * and the amount decide which channels can be used at checkout.
 */
export function buildTrialQuote({ planCode, billingCycle, offerId, amountMinor, methods, now = new Date() }) {
  const offer = trialOffer()

  /**
   * Trials are reported as unavailable rather than refused.
   *
   * The checkout distinguishes "not offered" from "you are not eligible": only
   * the second is worth showing as an error. A 501 becomes a clear message,
   * where a 400 would look like a malformed request.
   */
  if (!offer) {
    throw new AppError(
      'TRIAL_VERIFICATION_UNAVAILABLE',
      'Payment verification for the free trial is currently unavailable.',
      501,
    )
  }

  if (planCode !== offer.planCode) {
    throw new AppError('TRIAL_INELIGIBLE', 'The Enterprise trial is only offered on Enterprise.', 409)
  }

  const current = assertCurrentOffer(offerId)
  const firstBillingAt = trialEndsAtFrom(now)

  return {
    /**
     * Derived, not stored.
     *
     * Two quotes for the same terms are the same agreement, and a random id
     * would let a page left open across a wording change consent to terms it
     * never displayed. The timestamp is what makes one acceptance distinct from
     * another.
     */
    quoteId: `${current.offerId}:${billingCycle}:${now.toISOString()}`,
    planCode,
    billingCycle,
    // What the customer actually pays now: the verification charge. Zero would
    // mean nothing is charged, which Paystack will not do for a card.
    amountMinor: TRIAL_VERIFICATION_AMOUNT_MINOR,
    currency: 'KES',
    arrangement: 'ENTERPRISE_TRIAL',
    methods,
    trial: {
      offer: current,
      verification: { mode: 'CHARGE_AND_REFUND', amountMinor: TRIAL_VERIFICATION_AMOUNT_MINOR },
      // What will be charged when the trial ends, so the customer is told the
      // price they are agreeing to rather than discovering it later.
      recurringAmountMinor: amountMinor,
      startAt: now.toISOString(),
      expiresAt: firstBillingAt.toISOString(),
      firstBillingAt: firstBillingAt.toISOString(),
    },
  }
}
