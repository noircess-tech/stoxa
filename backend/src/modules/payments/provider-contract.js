import { conflict } from '../../utils/AppError.js'

// A charge status is only a prompt state. Access requires a full verified transaction.
export function assertSettlement(attempt, data) {
  const channels = { CARD: 'card', MPESA: 'mobile_money', MPESA_TILL: 'mobile_money', PESALINK: 'bank_transfer' }
  const metadata = data?.metadata
  if (data?.status !== 'success' || data.reference !== attempt.providerReference ||
      data.currency !== 'KES' || attempt.currency !== 'KES' ||
      !Number.isSafeInteger(Number(data.amount)) || Number(data.amount) !== attempt.amountMinor ||
      data.channel !== channels[attempt.method] ||
      metadata?.paymentId !== attempt.id ||
      metadata?.organisationId !== attempt.subscription?.organisationId ||
      !Number.isFinite(Date.parse(data.paid_at))) {
    // Never mark this retryable: money may have moved, but the evidence is incomplete.
    throw conflict('PAYMENT_VERIFICATION_MISMATCH', 'We could not verify all payment details. Contact support before paying again.')
  }
}

export function assertTrialConsent(attempt) {
  // A verified payment grants the trial with accepted terms. Reusable card
  // authorization is a separate capability, not a condition of trial access.
  if (attempt.arrangement !== 'ENTERPRISE_TRIAL') return
  if (attempt.consent?.accepted !== true || !attempt.consent.termsVersion) {
    throw conflict('TRIAL_CONSENT_REQUIRED', 'Payment was received but trial consent needs support review. Do not pay again.')
  }
}

export function bankTransferMaterial(data, reference) {
  const expiresAt = new Date(data?.account_expires_at)
  if (data?.reference !== reference || typeof data?.account_number !== 'string' || !data.account_number ||
      typeof data?.transaction_reference !== 'string' || !data.transaction_reference ||
      !Number.isFinite(expiresAt.getTime())) {
    throw conflict('BANK_TRANSFER_DETAILS_UNAVAILABLE', 'Transfer instructions are unavailable. Check this payment before trying again.')
  }
  return {
    bankAccountNumber: data.account_number,
    bankNarration: data.transaction_reference,
    bankName: typeof data.bank?.name === 'string' ? data.bank.name : null,
    bankAccountName: typeof data.account_name === 'string' ? data.account_name : null,
    expiresAt,
  }
}
