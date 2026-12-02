import { AppError } from '../../utils/AppError.js'
import { findPlan, totalMinorFor } from '../organisations/organisation.subscription.validation.js'

/**
 * The payment methods the checkout offers, in the order the screen shows them.
 *
 * `available` is computed, never stored: whether a method can be used depends
 * on merchant configuration and on the amount, so a cached answer goes stale the
 * moment either changes.
 */
export const paymentMethods = ['MPESA', 'MPESA_TILL', 'PESALINK', 'CARD']
export const billingCycles = ['MONTHLY', 'ANNUAL']

const phonePattern = /^\+?[\d ()-]+$/

const quoteArrangements = ['PAID', 'ENTERPRISE_TRIAL']

/**
 * A quote request.
 *
 * `arrangement` is absent on the paid checkout that shipped first, so its
 * absence means PAID rather than an error. That keeps an older client working
 * against a newer API instead of failing it for a parameter it never sent.
 */
export function parseQuoteQuery(query) {
  const planCode = typeof query.planCode === 'string' ? query.planCode.trim().toUpperCase() : ''
  const billingCycle = typeof query.billingCycle === 'string' ? query.billingCycle.trim().toUpperCase() : ''
  const arrangement = typeof query.arrangement === 'string' ? query.arrangement.trim().toUpperCase() : 'PAID'
  const offerId = typeof query.offerId === 'string' ? query.offerId.trim() : ''

  const fields = {}
  if (!findPlan(planCode)) fields.planCode = 'Choose one of the available plans.'
  if (!billingCycles.includes(billingCycle)) fields.billingCycle = 'Choose monthly or annual billing.'
  if (!quoteArrangements.includes(arrangement)) fields.arrangement = 'Choose a valid payment arrangement.'
  if (arrangement === 'ENTERPRISE_TRIAL' && !offerId) fields.offerId = 'A trial quote needs the offer being accepted.'

  if (Object.keys(fields).length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, { details: fields })
  }

  return { planCode, billingCycle, arrangement, offerId: offerId || null,
    ...(typeof query.configurationQuoteId === 'string' ? { configurationQuoteId: query.configurationQuoteId } : {}) }
}

/**
 * A start-payment request.
 *
 * `expectedAmountMinor` is required rather than optional: it is the customer's
 * confirmation of the figure they were shown. Comparing it against the server
 * total is what turns a silent overcharge into a visible 409, so a request
 * without it cannot be safely accepted.
 *
 * `idempotencyKey` is likewise required. Retrying a payment start without one
 * is how a double tap becomes a double charge.
 */
export function parseStartPayment(body) {
  if (typeof body !== 'object' || body === null) {
    throw new AppError('INVALID_REQUEST', 'Send a JSON object with the payment details.', 400)
  }

  const text = (value) => (typeof value === 'string' ? value.trim() : '')
  const planCode = text(body.planCode).toUpperCase()
  const billingCycle = text(body.billingCycle).toUpperCase()
  const method = text(body.method).toUpperCase()
  const idempotencyKey = text(body.idempotencyKey)
  const phoneNumber = text(body.phoneNumber)
  const tillNumber = text(body.tillNumber)
  const arrangement = text(body.arrangement).toUpperCase() || 'PAID'
  const quoteId = text(body.quoteId)
  const consent = body.consent

  const fields = {}

  if (!findPlan(planCode)) fields.planCode = 'Choose one of the available plans.'
  if (!billingCycles.includes(billingCycle)) fields.billingCycle = 'Choose monthly or annual billing.'
  if (!paymentMethods.includes(method)) fields.method = 'Choose a payment method.'

  /**
   * A positive integer of minor units.
   *
   * Not `> 0`: a trial charges KES 50.00 to verify a card, which is positive but
   * far below any subscription price, and its agreement is the quote rather
   * than the plan. The amount is checked against the server total in the
   * service, which is where a mismatch becomes a visible 409.
   */
  if (!Number.isSafeInteger(body.expectedAmountMinor) || body.expectedAmountMinor <= 0) {
    fields.expectedAmountMinor = 'Reload the page to get the current amount.'
  }

  if (arrangement === 'ENTERPRISE_TRIAL' && (consent?.accepted !== true || !text(consent.termsVersion))) {
    fields.consent = 'Accept the current recurring billing terms.'
  }

  if (!quoteArrangements.includes(arrangement)) {
    fields.arrangement = 'Choose a valid payment arrangement.'
  }

  if (idempotencyKey === '' || idempotencyKey.length > 128) {
    fields.idempotencyKey = 'Reload the page and try again.'
  }

  // Method-specific input. Validated only for the method chosen, so an extra
  // field for a different method does not block a valid request.
  if (method === 'MPESA') {
    const digits = phoneNumber.replace(/\D/g, '')
    if (!phonePattern.test(phoneNumber) || digits.length < 9 || digits.length > 15) {
      fields.phoneNumber = 'Enter the M-PESA number that will approve the payment.'
    }
  }

  if (method === 'MPESA_TILL') {
    // A till is entered as a digit string; no leading plus and no separators.
    if (!/^\d{4,10}$/.test(tillNumber)) {
      fields.tillNumber = 'Enter the till number digits only.'
    }
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, { details: fields })
  }

  return {
    planCode,
    billingCycle,
    method,
    arrangement,
    ...(arrangement === 'ENTERPRISE_TRIAL' ? { consent: { accepted: true, termsVersion: text(consent.termsVersion) } } : {}),
    // The quote the customer consented to. Carried through so a payment can be
    // checked against the terms it was quoted instead of the current ones.
    quoteId: quoteId || null,
    configurationQuoteId: text(body.configurationQuoteId) || null,
    expectedAmountMinor: body.expectedAmountMinor,
    idempotencyKey,
    phoneNumber: method === 'MPESA' ? phoneNumber : null,
    tillNumber: method === 'MPESA_TILL' ? tillNumber : null,
  }
}

/**
 * The server total for a selection. Same arithmetic the quote and the plan
 * selection endpoint use, so the three cannot disagree.
 */
export function amountFor(planCode, billingCycle) {
  const plan = findPlan(planCode)
  return { plan, amountMinor: totalMinorFor(plan, billingCycle) }
}

/**
 * An OTP submission for a charge that answered `send_otp`.
 *
 * Paystack only sends the prompt after the OTP clears, so a charge can sit
 * invisible to the customer until this is supplied.
 */
export function parseChargeOtp(body) {
  if (typeof body !== 'object' || body === null) {
    throw new AppError('INVALID_REQUEST', 'Send a JSON object with the OTP.', 400)
  }

  const otp = typeof body.otp === 'string' ? body.otp.trim() : ''
  const fields = {}
  if (!/^\d{4,8}$/.test(otp)) {
    fields.otp = 'Enter the code you received.'
  }

  if (Object.keys(fields).length > 0) {
    throw new AppError('VALIDATION_FAILED', 'Check the highlighted fields.', 400, { details: fields })
  }

  return { otp }
}
