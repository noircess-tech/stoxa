import { conflict } from '../../utils/AppError.js'

// An old configuration quote is the only reliable source for removing tax from
// a subscription that was activated while EXCLUSIVE tax was enabled. The
// stored recurring amount alone cannot tell tax from purchased capacity.
export function taxAdjustedRecurringAmountMinor(subscription, snapshot, { taxEnabled = process.env.SUBSCRIPTION_TAX_ENABLED === 'true' } = {}) {
  const agreed = subscription?.recurringAmountMinor
  if (!Number.isSafeInteger(agreed) || agreed <= 0 || taxEnabled || !subscription.configurationVersion) return agreed

  const breakdown = snapshot?.breakdown
  const subtotal = breakdown?.subtotalMinor
  const total = breakdown?.totalMinor
  const tax = breakdown?.taxMinor
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0 || total !== agreed ||
      !Number.isSafeInteger(tax) || tax < 0 || total - subtotal !== tax) {
    throw conflict('RENEWAL_PRICE_REVIEW_REQUIRED', 'The renewal price needs review before payment.')
  }
  return subtotal
}

export async function renewalAmountMinor(tx, subscription) {
  if (!subscription?.configurationVersion || process.env.SUBSCRIPTION_TAX_ENABLED === 'true' ||
      !Number.isSafeInteger(subscription.recurringAmountMinor) || subscription.recurringAmountMinor <= 0) {
    return subscription?.recurringAmountMinor
  }
  const paymentId = subscription.activationPaymentId ?? subscription.verificationPaymentId
  const attempt = paymentId ? await tx.paymentAttempt.findUnique({
    where: { id: paymentId }, select: { configurationSnapshot: true },
  }) : null
  return taxAdjustedRecurringAmountMinor(subscription, attempt?.configurationSnapshot)
}
