import { getJson, postJson } from '../../../services/apiClient.js'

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
  confirmed: 'CONFIRMED',
  failed: 'FAILED',
  expired: 'EXPIRED',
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

function validAmount(amount) {
  return Number.isSafeInteger(amount) && amount > 0
}

function nonEmptyString(value) {
  return typeof value === 'string' && Boolean(value.trim())
}

function bankTransferDetails(details) {
  if (!details || !['bankName', 'accountName', 'accountNumber', 'narration'].every(field => nonEmptyString(details[field])) ||
      !nonEmptyString(details.expiresAt) || !Number.isFinite(Date.parse(details.expiresAt))) return null

  const { bankName, accountName, accountNumber, narration, expiresAt } = details
  return { bankName, accountName, accountNumber, narration, expiresAt }
}

function normalizePayment(payment) {
  const pending = payment.status === paymentStatuses.pending
  const card = pending && payment.method === paymentMethods.card
  return {
    ...payment,
    accessCode: card && typeof payment.accessCode === 'string' && /^[\w-]{1,256}$/.test(payment.accessCode)
      ? payment.accessCode : null,
    bankTransfer: pending && payment.method === paymentMethods.pesalink ? bankTransferDetails(payment.bankTransfer) : null,
  }
}

function validPayment(payment) {
  return typeof payment?.paymentId === 'string' && Boolean(payment.paymentId.trim()) &&
    Object.values(paymentStatuses).includes(payment.status) &&
    Object.values(paymentMethods).includes(payment.method) &&
    validAmount(payment.amountMinor) &&
    payment.currency === 'KES'
}

export async function getPaymentQuote(organisationId, planCode, billingCycle, signal) {
  const query = new URLSearchParams({ planCode, billingCycle })
  const response = await getJson(`${paymentsPath(organisationId)}/quote?${query}`, { signal, cache: 'no-store', sessionRequired: true })
  if (response.status === 401 || response.status === 403) {
    throw new PaymentRequestError('Sign in again to continue to payment.', { status: response.status })
  }
  if (response.status === 404 || response.status === 501) {
    throw new PaymentRequestError('Online payments aren’t available yet.', { status: response.status })
  }

  const quote = await response.json().catch(() => null)
  if (!response.ok || quote?.currency !== 'KES' || quote.planCode !== planCode || quote.billingCycle !== billingCycle ||
      !validAmount(quote.amountMinor) || !Array.isArray(quote.methods) ||
      !quote.methods.every(method => Object.hasOwn(paymentMethodLabels, method?.method) && typeof method.available === 'boolean') ||
      new Set(quote.methods.map(method => method.method)).size !== quote.methods.length) {
    throw new PaymentRequestError('We couldn’t confirm the amount and available payment methods. Try again.')
  }
  return quote
}

export async function startPayment(organisationId, request, csrfToken) {
  let response
  try {
    response = await postJson(paymentsPath(organisationId), request, { csrfToken, sessionRequired: true })
  } catch {
    throw new PaymentRequestError(unknownPayment, { unconfirmed: true })
  }

  const payment = await response.json().catch(() => null)
  if (response.ok && validPayment(payment)) return normalizePayment(payment)
  const { status } = response
  if (status === 401 || status === 403) {
    throw new PaymentRequestError('Sign in again to start a payment.', { status, code: 'SIGN_IN_REQUIRED' })
  }
  if (status === 404 || status === 501) {
    throw new PaymentRequestError('Payments are temporarily unavailable. Try again later.', { status })
  }
  if (status === 409 && payment?.code === 'PRICE_CHANGED') {
    throw new PaymentRequestError('The subscription price changed. Review the updated plan price before paying.',
      { status, code: payment.code })
  }
  if (payment?.code === 'PAYMENT_METHOD_UNAVAILABLE' && [400, 409, 422].includes(status)) {
    throw new PaymentRequestError('This method is unavailable for the selected amount. Check the available methods again.',
      { status, code: payment.code })
  }
  if (payment?.code === 'PAYMENT_NOT_STARTED' && status === 409) {
    /**
     * The server reached the provider and was refused, so nothing was charged
     * and there is nothing to look up. Marked confirmed-not-started rather than
     * unconfirmed: an unconfirmed error keeps the same idempotency key, and
     * replaying it would return the dead attempt instead of starting a new one.
     */
    throw new PaymentRequestError(
      payment.message || 'We could not start that payment. Try again.',
      { status, code: payment.code },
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
  const payment = await response.json().catch(() => null)
  if (!response.ok || !validPayment(payment) || payment.paymentId !== paymentId) {
    throw new PaymentRequestError('We couldn’t check this payment. Try checking its status again.')
  }

  return normalizePayment(payment)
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

  const payment = await response.json().catch(() => null)
  if (response.ok && validPayment(payment)) return normalizePayment(payment)

  const { status } = response
  if (status === 409 && payment?.code === 'PAYMENT_NOT_PENDING') {
    throw new PaymentRequestError('That payment is no longer waiting for a code.', { status, code: payment.code })
  }
  if (status === 409 && payment?.code === 'OTP_NOT_REQUIRED') {
    throw new PaymentRequestError('That payment does not need a code.', { status, code: payment.code })
  }
  if (status === 404) {
    throw new PaymentRequestError('We couldn’t find that payment.', { status })
  }
  if (status === 400 || status === 422) {
    throw new PaymentRequestError('Check the code and try again.', { status })
  }
  throw new PaymentRequestError('We couldn’t confirm that code. Try again.', { unconfirmed: true, status })
}
