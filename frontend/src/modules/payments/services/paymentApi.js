import { getJson, postJson } from '../../../services/apiClient.js'

export const paymentMethods = {
  mpesa: 'MPESA',
  card: 'CARD',
}

export const paymentStatuses = {
  pending: 'PENDING',
  confirmed: 'CONFIRMED',
  failed: 'FAILED',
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

function hostedCheckoutUrl(value) {
  if (typeof value !== 'string' || !URL.canParse(value)) return null
  const url = new URL(value)
  return url.protocol === 'https:' && !url.username && !url.password ? url.href : null
}

function validPayment(payment) {
  return typeof payment?.paymentId === 'string' && Boolean(payment.paymentId.trim()) &&
    Object.values(paymentStatuses).includes(payment.status) &&
    Object.values(paymentMethods).includes(payment.method) &&
    Number.isSafeInteger(payment.amountMinor) && payment.amountMinor >= 0 &&
    payment.currency === 'KES'
}

export async function startPayment(organisationId, request, csrfToken) {
  let response
  try {
    response = await postJson(paymentsPath(organisationId), request, { csrfToken })
  } catch {
    throw new PaymentRequestError(unknownPayment, { unconfirmed: true })
  }

  const payment = await response.json().catch(() => null)
  if (response.ok && validPayment(payment)) return payment
  const { status } = response
  if (status === 401 || status === 403) {
    throw new PaymentRequestError('Sign in again to start a payment.', { status })
  }
  if (status === 404 || status === 501) {
    throw new PaymentRequestError('Payments are temporarily unavailable. Try again later.', { status })
  }
  if (status === 409 && payment?.code === 'PRICE_CHANGED') {
    throw new PaymentRequestError('The subscription price changed. Review the updated plan price before paying.',
      { status, code: payment.code })
  }
  if (status === 400 || status === 422) {
    throw new PaymentRequestError('Check your payment details and try again.', { status })
  }
  throw new PaymentRequestError(unknownPayment, { unconfirmed: true, status })
}

export async function getPaymentStatus(organisationId, paymentId, signal) {
  const response = await getJson(`${paymentsPath(organisationId)}/${encodeURIComponent(paymentId)}`, {
    signal,
    cache: 'no-store',
  })
  if (response.status === 401 || response.status === 403) {
    throw new PaymentRequestError('Sign in to view your payment status.', { status: response.status })
  }
  const payment = await response.json().catch(() => null)
  if (!response.ok || !validPayment(payment) || payment.paymentId !== paymentId) {
    throw new PaymentRequestError('We couldn’t check this payment. Try checking its status again.')
  }

  return { ...payment, checkoutUrl: hostedCheckoutUrl(payment.checkoutUrl) }
}
