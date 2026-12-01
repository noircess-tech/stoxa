export const arrangements = {
  paid: 'PAID',
  trial: 'ENTERPRISE_TRIAL',
  /**
   * The trial is chosen but no card has been verified yet.
   *
   * Distinct from `trial`, which means a trial is running. The server writes
   * this on selection and promotes it to ENTERPRISE_TRIAL only when a charge
   * confirms, so the two must not be treated as the same thing here: a saved
   * selection is pending, and a granted trial is not.
   */
  trialPending: 'TRIAL_PENDING',
  complimentary: 'COMPLIMENTARY',
}

export const enterprisePlanCode = 'ENTERPRISE'
export const trialMonths = 5

/**
 * Charged to verify a card, then refunded, in minor units.
 *
 * Mirrors TRIAL_VERIFICATION_AMOUNT_MINOR on the server. KES 50.00 is Paystack's
 * minimum card charge in Kenya, so a trial cannot verify a card for nothing.
 * The two must agree: the checkout refuses a quote whose amount differs from
 * it, and a stale figure here would show a charge the server will not make.
 */
export const trialVerificationAmountMinor = 5000
export const trialDiscountBps = 10_000

/**
 * How a card is verified before a trial starts.
 *
 * `chargeAndRefund` is the only mode that can work: Paystack's minimum card
 * charge in Kenya is KES 50.00, so a zero-amount charge is refused outright and
 * verifies nothing. `unavailable` is kept so the checkout can still render a
 * merchant that has no card channel at all.
 */
export const verificationModes = {
  chargeAndRefund: 'CHARGE_AND_REFUND',
  zeroAmount: 'ZERO_AMOUNT',
  unavailable: 'UNAVAILABLE',
}

export const subscriptionStatusLabels = {
  ACTIVE: 'Active',
  PENDING_PAYMENT: 'Pending payment',
  PENDING_VERIFICATION: 'Payment method verification pending',
  ACTIVE_TRIAL: 'Active free trial',
  ACTIVE_COMPLIMENTARY: 'Complimentary access',
  TRIAL_EXPIRED: 'Trial expired',
  PAST_DUE: 'Past due',
  SUSPENDED: 'Suspended',
  EXPIRED: 'Expired',
  CANCELLED: 'Cancelled',
}

export function nonEmptyString(value) {
  return typeof value === 'string' && Boolean(value.trim())
}

export function minorAmount(value) {
  return Number.isSafeInteger(value) && value >= 0
}

export function validDate(value) {
  return typeof value === 'string' && Number.isFinite(Date.parse(value))
}

export function parseTrialOffer(offer) {
  if (offer?.planCode !== enterprisePlanCode || !nonEmptyString(offer.offerId) ||
      offer.currency !== 'KES' || offer.durationMonths !== trialMonths || offer.discountBps !== trialDiscountBps ||
      offer.subscriptionAmountMinor !== 0 || !nonEmptyString(offer.terms?.version) ||
      !nonEmptyString(offer.terms.trial) || !nonEmptyString(offer.terms.renewal) ||
      !nonEmptyString(offer.terms.cancellation)) return null
  return offer
}

export function parseComplimentaryActivation(activation) {
  if (activation?.arrangement !== arrangements.complimentary || activation.authorized !== true ||
      !['PENDING', 'ACTIVE', 'FAILED'].includes(activation.status) || !nonEmptyString(activation.planName) ||
      activation.paymentExempt !== true || activation.amountMinor !== 0 || activation.autoRenewal !== false) return null
  return activation
}

export function hasSubscriptionAccess(subscription) {
  const { status, arrangement, accessGranted } = subscription ?? {}
  if (status === 'ACTIVE_TRIAL') return arrangement === arrangements.trial && accessGranted === true
  if (status === 'ACTIVE_COMPLIMENTARY') return arrangement === arrangements.complimentary && accessGranted === true
  return status === 'ACTIVE' && (arrangement == null || arrangement === arrangements.paid) && accessGranted !== false
}

export const billingActionLabels = {
  MANAGE: 'Manage subscription',
  UPDATE_PAYMENT_METHOD: 'Update payment method',
  CANCEL_RENEWAL: 'Cancel automatic renewal',
  CANCEL_TRIAL: 'Cancel trial',
  PURCHASE_PAID: 'Purchase a paid subscription',
}

export const billingEventLabels = {
  PAYMENT_METHOD_VERIFIED: 'Payment method verified',
  TRIAL_ACTIVATED: 'Enterprise trial activated',
  VERIFICATION_REFUND_INITIATED: 'Verification refund initiated',
  VERIFICATION_REFUND_COMPLETED: 'Verification refund processed',
  VERIFICATION_REFUND_FAILED: 'Verification refund unsuccessful',
  TRIAL_EXPIRY_30_DAYS: 'Trial expires in 30 days',
  TRIAL_EXPIRY_7_DAYS: 'Trial expires in 7 days',
  TRIAL_EXPIRY_1_DAY: 'Trial expires in 1 day',
  BILLING_UPCOMING: 'Subscription payment upcoming',
  TRIAL_CONVERTED: 'Paid subscription activated',
  BILLING_FAILED: 'Subscription payment failed',
  TRIAL_CANCELLED: 'Trial cancelled',
  TRIAL_EXPIRED: 'Trial expired',
  RENEWAL_CANCELLED: 'Automatic renewal cancelled',
}
