import { getJson, postJson } from '../../../services/apiClient.js'
import { arrangements, enterprisePlanCode, minorAmount, nonEmptyString, parseTrialOffer, trialVerificationAmountMinor, validDate, verificationModes } from '../../subscriptions/services/subscriptionLifecycle.js'

export const paymentMethods = {
  mpesa: 'MPESA',
  till: 'MPESA_TILL',
  pesalink: 'PESALINK',
  card: 'CARD',
}

export const paymentMethodLabels = {
  [paymentMethods.mpesa]: 'M-PESA',
  [paymentMethods.till]: 'M-PESA Till',
  [paymentMethods.pesalink]: 'PesaLink',
  [paymentMethods.card]: 'Debit or credit card',
}

export const paymentStatuses = {
  pending: 'PENDING',
  processing: 'PROCESSING',
  cancelled: 'CANCELLED',
  confirmed: 'CONFIRMED',
  failed: 'FAILED',
  expired: 'EXPIRED',
}

const activationStatuses = ['NOT_STARTED', 'PENDING', 'ACTIVE', 'FAILED']
const chargedVerificationModes = [verificationModes.charge, verificationModes.chargeAndRefund]

const trialRequestErrors = {
  TRIAL_QUOTE_EXPIRED: 'This quote expired. Refresh the verification options and review the current terms.',
  TRIAL_VERIFICATION_UNAVAILABLE: 'Card verification for the free trial is currently unavailable.',
  CONSENT_TERMS_CHANGED: 'The recurring billing terms changed. Refresh the quote to review them.',
  TRIAL_INELIGIBLE: 'This organisation is no longer eligible for an Enterprise trial.',
}

const unknownPayment = 'We couldn’t confirm that the payment request went through. Check the same request before trying another payment.'

export class PaymentRequestError extends Error {
  constructor(message, { unconfirmed = false, status, code } = {}) {
    super(message)
    this.unconfirmed = unconfirmed
    this.status = status
    this.code = code
  }
}

function paymentsPath(organisationId) {
  return `/api/organisations/${encodeURIComponent(organisationId)}/payments`
}

export function validAmount(amount) {
  return Number.isSafeInteger(amount) && amount > 0
}

function hostedPaystackUrl(value) {
  if (!nonEmptyString(value)) return null
  try {
    const url = new URL(value)
    return url.origin === 'https://checkout.paystack.com' && !url.username && !url.password ? url.href : null
  } catch {
    return null
  }
}

function bankTransferDetails(details) {
  if (!details || !['bankName', 'accountName', 'accountNumber', 'narration'].every(field => nonEmptyString(details[field])) ||
      !nonEmptyString(details.expiresAt) || !Number.isFinite(Date.parse(details.expiresAt))) return null

  const { bankName, accountName, accountNumber, narration, expiresAt } = details
  return { bankName, accountName, accountNumber, narration, expiresAt }
}

function parseVerification(trial) {
  if (!['AWAITING_CHECKOUT', 'PENDING', 'VERIFIED', 'FAILED', 'CANCELLED'].includes(trial?.verificationStatus) ||
      !activationStatuses.includes(trial.activationStatus) ||
      !activationStatuses.includes(trial.organisationStatus)) return null
  return {
    verificationStatus: trial.verificationStatus,
    activationStatus: trial.activationStatus,
    organisationStatus: trial.organisationStatus,
    verificationMode: trial.verificationMode,
    verificationAmountMinor: minorAmount(trial.verificationAmountMinor) ? trial.verificationAmountMinor : null,
    refundStatus: ['PENDING', 'COMPLETED', 'FAILED'].includes(trial.refundStatus) ? trial.refundStatus : null,
  }
}

export function parsePayment(payment) {
  if (!nonEmptyString(payment?.paymentId) || !Object.values(paymentStatuses).includes(payment.status) ||
      !Object.values(paymentMethods).includes(payment.method) || payment.currency !== 'KES') return null

  const arrangement = payment.arrangement ?? arrangements.paid
  const trial = arrangement === arrangements.trial ? parseVerification(payment.trial) : null
  // Existing attempts keep the verification amount recorded when they were created.
  if (arrangement === arrangements.paid ? !validAmount(payment.amountMinor) :
      !trial || !chargedVerificationModes.includes(trial.verificationMode) || !validAmount(payment.amountMinor) ||
      payment.amountMinor !== trial.verificationAmountMinor || payment.method !== paymentMethods.card) return null

  const pending = payment.status === paymentStatuses.pending
  const canOpenCheckout = pending && (!trial || trial.verificationStatus === 'AWAITING_CHECKOUT')
  const allowPopup = canOpenCheckout && payment.method === paymentMethods.card
  return {
    paymentId: payment.paymentId,
    method: payment.method,
    status: payment.status,
    currency: payment.currency,
    amountMinor: payment.amountMinor,
    reference: nonEmptyString(payment.reference) ? payment.reference : null,
    createdAt: validDate(payment.createdAt) ? payment.createdAt : null,
    planName: nonEmptyString(payment.planName) ? payment.planName : null,
    checkoutUrl: canOpenCheckout ? hostedPaystackUrl(payment.checkoutUrl) : null,
    arrangement,
    trial,
    organisationStatus: activationStatuses.includes(payment.organisationStatus) ? payment.organisationStatus : null,
    retryAllowed: typeof payment.retryAllowed === 'boolean' ? payment.retryAllowed : null,
    accessCode: allowPopup && typeof payment.accessCode === 'string' && /^[\w-]{1,256}$/.test(payment.accessCode)
      ? payment.accessCode : null,
    bankTransfer: pending && payment.method === paymentMethods.pesalink ? bankTransferDetails(payment.bankTransfer) : null,
  }
}

export function paymentVerified(payment) {
  return payment?.status === paymentStatuses.confirmed &&
    (!payment.trial || payment.trial.verificationStatus === 'VERIFIED')
}

export function paymentInProgress(payment) {
  const { trial, status } = payment ?? {}
  if (!trial) return status === paymentStatuses.pending || status === paymentStatuses.processing ||
    payment?.organisationStatus === 'PENDING'
  return ['AWAITING_CHECKOUT', 'PENDING'].includes(trial.verificationStatus) ||
    trial.activationStatus === 'PENDING' || trial.organisationStatus === 'PENDING' ||
    trial.refundStatus === 'PENDING'
}

export function latestPaymentId(progress) {
  if (progress?.payment === null) return null
  const { paymentId, status } = progress?.payment ?? {}
  return nonEmptyString(paymentId) && Object.values(paymentStatuses).includes(status) ? paymentId : undefined
}

export function canRetryPayment(payment) {
  if (!payment || paymentVerified(payment) || paymentInProgress(payment) || payment.retryAllowed === false) return false
  const terminal = [paymentStatuses.failed, paymentStatuses.cancelled, paymentStatuses.expired].includes(payment.status)
  return terminal && (payment.retryAllowed === true ||
    (payment.arrangement === arrangements.paid && payment.status !== paymentStatuses.cancelled))
}

export function canStartTrialVerification(quote) {
  const verification = quote?.trial?.verification
  return quote?.arrangement === arrangements.trial && chargedVerificationModes.includes(verification?.mode) &&
    verification.amountMinor === trialVerificationAmountMinor &&
    quote.methods?.some(method => method.method === paymentMethods.card && method.available) === true
}

function validTrialQuote(quote, offerId) {
  const { offer, verification, recurringAmountMinor, startAt, expiresAt, firstBillingAt } = quote.trial ?? {}
  /**
   * The quoted amount is the verification charge, not zero.
   *
   * A quote promising KES 0 would be rejected by Paystack outright, since
   * KES 50.00 is the card minimum, so accepting one here would let a checkout
   * proceed into a charge that can never succeed.
   */
  return quote.planCode === enterprisePlanCode && nonEmptyString(quote.quoteId) &&
    parseTrialOffer(offer) && offer.offerId === offerId &&
    validAmount(recurringAmountMinor) && [startAt, expiresAt, firstBillingAt].every(value => value == null || validDate(value)) &&
    (verification?.mode === verificationModes.unavailable ||
      (chargedVerificationModes.includes(verification?.mode) && validAmount(verification.amountMinor) &&
        quote.amountMinor === verification.amountMinor)) &&
    quote.methods.every(method => method.method === paymentMethods.card)
}

export async function getPaymentQuote(organisationId, planCode, billingCycle, signal, offerId, configurationQuoteId, configuredAmount) {
  const query = new URLSearchParams({ planCode, billingCycle })
  if (configurationQuoteId) query.set('configurationQuoteId', configurationQuoteId)
  const arrangement = offerId ? arrangements.trial : arrangements.paid
  if (offerId) {
    query.set('arrangement', arrangement)
    query.set('offerId', offerId)
  }
  const response = await getJson(`${paymentsPath(organisationId)}/quote?${query}`, { signal, cache: 'no-store', sessionRequired: true })
  if (response.status === 401 || response.status === 403) {
    throw new PaymentRequestError('Sign in again to continue to payment.', { status: response.status })
  }
  if (response.status === 404 || response.status === 501) {
    throw new PaymentRequestError(offerId ? 'Trial verification isn’t available yet.' : 'Online payments aren’t available yet.', { status: response.status })
  }

  const quote = await response.json().catch(() => null)
  if (!response.ok || quote?.currency !== 'KES' || quote.planCode !== planCode || quote.billingCycle !== billingCycle ||
      (configurationQuoteId && (quote.configurationQuoteId !== configurationQuoteId || quote.amountMinor !== configuredAmount)) ||
      (quote.arrangement ?? arrangements.paid) !== arrangement || !Array.isArray(quote.methods) ||
      !quote.methods.every(method => Object.hasOwn(paymentMethodLabels, method?.method) && typeof method.available === 'boolean') ||
      new Set(quote.methods.map(method => method.method)).size !== quote.methods.length ||
      (offerId ? !validTrialQuote(quote, offerId) : !validAmount(quote.amountMinor))) {
    throw new PaymentRequestError('We couldn’t confirm the amount and available payment methods. Try again.')
  }
  return { ...quote, arrangement, billingEmail: nonEmptyString(quote.billingEmail) ? quote.billingEmail : null }
}

export async function startPayment(organisationId, request, csrfToken) {
  let response
  try {
    response = await postJson(paymentsPath(organisationId), request, { csrfToken, sessionRequired: true })
  } catch {
    throw new PaymentRequestError(unknownPayment, { unconfirmed: true })
  }

  const result = await response.json().catch(() => null)
  const payment = parsePayment(result)
  if (response.ok && payment?.arrangement === (request.arrangement ?? arrangements.paid) && payment.method === request.method) return payment
  const { status } = response
  if (status === 401 || status === 403) {
    throw new PaymentRequestError('Sign in again to start a payment.', { status, code: 'SIGN_IN_REQUIRED' })
  }
  if (status === 404 || status === 501) {
    throw new PaymentRequestError('Payments are temporarily unavailable. Try again later.', { status })
  }
  if (status === 409 && ['QUOTE_EXPIRED', 'QUOTE_CONFIRMATION_REQUIRED'].includes(result?.code)) {
    throw new PaymentRequestError('Review and confirm your subscription again before paying.', { status, code: result.code })
  }
  if (status === 409 && result?.code === 'PRICE_CHANGED') {
    throw new PaymentRequestError('The subscription price changed. Review the updated plan price before paying.',
      { status, code: result.code })
  }
  if (result?.code === 'PAYMENT_METHOD_UNAVAILABLE' && [400, 409, 422].includes(status)) {
    throw new PaymentRequestError('This method is unavailable for the selected amount. Check the available methods again.',
      { status, code: result.code })
  }
  if (request.arrangement === arrangements.trial && [400, 409, 422].includes(status) &&
      Object.hasOwn(trialRequestErrors, result?.code)) {
    throw new PaymentRequestError(trialRequestErrors[result.code], { status, code: result.code })
  }
  if (result?.code === 'PAYMENT_NOT_STARTED' && status === 409) {
    /**
     * The server reached the provider and was refused, so nothing was charged
     * and there is nothing to look up. Marked confirmed-not-started rather than
     * unconfirmed: an unconfirmed error keeps the same idempotency key, and
     * replaying it would return the dead attempt instead of starting a new one.
     */
    throw new PaymentRequestError(
      nonEmptyString(result.message) ? result.message : 'We could not start that payment. Try again.',
      { status, code: result.code },
    )
  }
  if (status === 400 || status === 422) {
    throw new PaymentRequestError('Check your payment details and try again.', { status })
  }
  throw new PaymentRequestError(unknownPayment, { unconfirmed: true, status })
}

/**
 * `immediate` asks the server to skip its poll throttle.
 *
 * Sent when the popup closes: a decline or a success has just happened and the
 * customer is watching, so the answer cannot wait out the interval.
 */
export async function getPaymentStatus(organisationId, paymentId, signal, { immediate = false } = {}) {
  const query = immediate ? '?check=now' : ''
  const response = await getJson(`${paymentsPath(organisationId)}/${encodeURIComponent(paymentId)}${query}`, {
    signal,
    cache: 'no-store',
    sessionRequired: true,
  })
  if (response.status === 401 || response.status === 403) {
    throw new PaymentRequestError('Sign in to view your payment status.', { status: response.status })
  }
  const payment = parsePayment(await response.json().catch(() => null))
  if (!response.ok || !payment || payment.paymentId !== paymentId) {
    throw new PaymentRequestError('We couldn’t check this payment. Try checking its status again.')
  }

  return payment
}

/**
 * Supplies the OTP a direct charge is waiting on.
 *
 * Only mobile money uses this. Paystack sends the prompt after the code
 * clears, so without it the charge stalls with nothing visible to the customer.
 */
export async function submitChargeOtp(organisationId, paymentId, otp, csrfToken) {
  let response
  try {
    response = await postJson(
      `${paymentsPath(organisationId)}/${encodeURIComponent(paymentId)}/otp`,
      { otp },
      { csrfToken, sessionRequired: true },
    )
  } catch {
    throw new PaymentRequestError('We couldn’t confirm that code. Try again.', { unconfirmed: true })
  }

  const result = await response.json().catch(() => null)
  const payment = parsePayment(result)
  if (response.ok && payment?.paymentId === paymentId) return payment

  const { status } = response
  if (status === 409 && result?.code === 'PAYMENT_NOT_PENDING') {
    throw new PaymentRequestError('That payment is no longer waiting for a code.', { status, code: result.code })
  }
  if (status === 409 && result?.code === 'OTP_NOT_REQUIRED') {
    throw new PaymentRequestError('That payment does not need a code.', { status, code: result.code })
  }
  if (status === 404) {
    throw new PaymentRequestError('We couldn’t find that payment.', { status })
  }
  if (status === 400 || status === 422) {
    throw new PaymentRequestError('Check the code and try again.', { status })
  }
  throw new PaymentRequestError('We couldn’t confirm that code. Try again.', { unconfirmed: true, status })
}
