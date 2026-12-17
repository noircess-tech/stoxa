import { saveVerifiedAuthorization } from '../subscriptions/billing-authorization.js'
import { confirmedPaymentQuote } from '../subscriptions/configuration.service.js'
import { AppError, conflict, notFound } from '../../utils/AppError.js'
import { env } from '../../config/env.js'
import * as repository from './payment.repository.js'
import { amountFor, paymentMethods } from './payment.validation.js'
import { ensurePlanRow } from '../organisations/organisation.repository.js'
import {
  initializeTransaction,
  verifyTransaction,
  chargeMobileMoney,
  chargeBankTransfer,
  chargeStatus,
  submitChargeOtp,
} from '../../integrations/card-payments/card.client.js'
import { assertSettlement, assertTrialConsent, bankTransferMaterial } from './provider-contract.js'
import { addBillingPeriod } from './billing-period.js'
import {
  TRIAL_VERIFICATION_AMOUNT_MINOR,
  buildTrialQuote,
  trialEndsAtFrom,
  trialOffer,
} from '../subscriptions/trial.catalogue.js'

/**
 * How long a pending attempt stays payable.
 *
 * After this the customer must start a new attempt. It exists so an abandoned
 * checkout cannot be confirmed hours later against a price the customer has
 * forgotten, and so the status page can tell the difference between "still
 * waiting" and "no longer possible".
 */
const ATTEMPT_TTL_MS = 30 * 60 * 1000

/**
 * How stale a pending attempt may be before its status is re-checked with the
 * provider.
 *
 * The status page polls every few seconds and each poll would otherwise be a
 * provider call — hundreds of them over one attempt's lifetime, for a payment
 * that almost always changes state less than a handful of times. Anything
 * inside this window is answered from our own row.
 */
const RECONCILE_INTERVAL_MS = 10 * 1000

const CSS = 'KES'

/**
 * Paystack channel names for each method the checkout offers.
 *
 * PesaLink uses bank_transfer through a direct charge; its merchant flag keeps
 * it unavailable in the quote until the channel is enabled on Paystack.
 */
const paystackChannels = {
  MPESA: ['mobile_money'],
  MPESA_TILL: ['mobile_money'],
  CARD: ['card'],
  PESALINK: ['bank_transfer'],
}

/**
 * Which methods can be offered right now.
 *
 * The decision is made here, not on the client, because it depends on server
 * configuration the client cannot see. Every entry is returned either way, with
 * `available` saying whether to enable it, so the screen can render a disabled
 * option with a reason instead of silently hiding it.
 */
export function quoteMethods(amountMinor) {
  const configured = Boolean(env.paystackSecretKey)
  // Paystack's per-transaction collection limits in Kenya. Apply these to the
  // final payable amount, including tax and add-ons, not just the base plan.
  const limits = {
    MPESA: { amountMinor: 15_000_000, name: 'M-PESA', label: 'KES 150,000' },
    MPESA_TILL: { amountMinor: 25_000_000, name: 'M-PESA Till', label: 'KES 250,000' },
    PESALINK: { amountMinor: 99_999_900, name: 'PesaLink', label: 'KES 999,999' },
  }

  return paymentMethods.map((method) => {
    if (!configured) {
      return { method, available: false, reason: 'Online payments are not configured yet.' }
    }
    if (amountMinor != null && limits[method] && amountMinor > limits[method].amountMinor) {
      return { method, available: false, reason: `${limits[method].name} supports at most ${limits[method].label} per payment.` }
    }
    if (method === 'PESALINK' && !env.pesalinkEnabled) {
      // Kept off until the merchant has PesaLink enabled in Paystack. Flipping
      // this on before then would show bank details that cannot be paid.
      return { method, available: false, reason: 'PesaLink is not available yet.' }
    }
    if (method === 'MPESA_TILL' && !env.mpesaTillEnabled) {
      return { method, available: false, reason: 'M-PESA Till is awaiting merchant availability and limit confirmation.' }
    }
    if (method === 'MPESA' && amountMinor != null && amountMinor < 1000) {
      return { method, available: false, reason: 'M-PESA wallet requires at least KES 10.' }
    }
    if ((method === 'MPESA' || method === 'MPESA_TILL') && !env.mpesaEnabled) {
      /**
       * Paystack refuses an initialize that names a channel the account does
       * not have, instead of ignoring the unknown channel. Offering M-PESA
       * before it is enabled therefore fails the whole request, including the
       * card attempt made from the same screen. Off until the account has it.
       *
       * The till flow shares the mobile_money channel, so it fails the same way
       * and is gated with it.
       */
      return { method, available: false, reason: 'M-PESA is not available yet.' }
    }
    return { method, available: true }
  })
}

export function quote({ planCode, billingCycle, arrangement = 'PAID', offerId = null }) {
  if (arrangement === 'ENTERPRISE_TRIAL') return trialQuote({ planCode, billingCycle, offerId })

  const { plan, amountMinor } = amountFor(planCode, billingCycle)

  return {
    planCode: plan.code,
    planName: plan.name,
    billingCycle,
    amountMinor,
    currency: CSS,
    arrangement: 'PAID',
    methods: quoteMethods(amountMinor),
  }
}

/**
 * The quote for an Enterprise trial.
 *
 * The rules live in the trial catalogue so they can be tested without pulling
 * in the database; this only supplies the price that applies once it ends.
 */
function trialQuote({ planCode, billingCycle, offerId }) {
  const { amountMinor } = amountFor(planCode, billingCycle)
  return buildTrialQuote({ planCode, billingCycle, offerId, amountMinor, methods: quoteMethods(TRIAL_VERIFICATION_AMOUNT_MINOR) })
}

/**
 * The customer-facing view of an attempt.
 *
 * `accessCode` and `checkoutUrl` are only meaningful while a hosted card
 * attempt is pending; handing them out for a confirmed payment would invite a
 * second checkout for something already paid for.
 */
function present(attempt) {
  const pending = attempt.status === 'PENDING'
  const view = {
    paymentId: attempt.id,
    method: attempt.method,
    amountMinor: attempt.amountMinor,
    currency: attempt.currency,
    status: attempt.status,
    // The browser refuses a trial payment it cannot recognise, so the
    // arrangement has to be in the response rather than inferred from the
    // amount -- KES 50 is indistinguishable from a small sale.
    arrangement: attempt.arrangement ?? 'PAID',
    reference: attempt.providerReference ?? attempt.id,
    createdAt: attempt.createdAt.toISOString(),
    expiresAt: attempt.expiresAt?.toISOString() ?? null,
    confirmedAt: attempt.confirmedAt?.toISOString() ?? null,
  }

  if (pending && attempt.method === 'CARD') {
    view.accessCode = attempt.accessCode
    view.checkoutUrl = attempt.checkoutUrl
  }

  if (pending && attempt.method === 'PESALINK') {
    view.bankTransfer = {
      bankName: attempt.bankName,
      accountName: attempt.bankAccountName,
      accountNumber: attempt.bankAccountNumber,
      narration: attempt.bankNarration,
      expiresAt: attempt.expiresAt?.toISOString() ?? null,
    }
  }

  if (attempt.arrangement === 'ENTERPRISE_TRIAL') view.trial = trialView(attempt)
  // A failed verification does not consume the trial; pending/confirmed charges cannot be retried.
  if (view.trial) view.retryAllowed = ['FAILED', 'CANCELLED', 'EXPIRED'].includes(attempt.status)

  return view
}

/**
 * The trial block the checkout parses.
 *
 * Without it, every trial payment was unreadable to the browser: the client
 * refuses an ENTERPRISE_TRIAL attempt that carries no `trial`, so a trial status
 * poll answered 200 and the page still said "we couldn't check this payment".
 * The verification paragraph on the billing screen, the retry button and the
 * status page were all unreachable for the same reason.
 *
 * Derived from the attempt rather than stored as four more columns. Each value
 * is a restatement of the attempt's own status, so a second copy could only
 * disagree with the row it describes -- and a disagreement here is the customer
 * being told their payment is verified when it is not.
 */
function trialView(attempt) {
  const status = attempt.status

  /**
   * VERIFIED means confirmed *and* actually granted.
   *
   * A confirmed attempt whose subscription never activated is not a verified
   * trial, and reporting it as one would show a customer access
   * that does not exist.
   */
  const granted = status === 'CONFIRMED' && attempt.subscription?.arrangement === 'ENTERPRISE_TRIAL' &&
    Boolean(attempt.subscription?.trialEndsAt)

  const verificationStatus = granted ? 'VERIFIED'
    : status === 'CONFIRMED' ? 'PENDING'
    : status === 'PENDING' && attempt.accessCode ? 'AWAITING_CHECKOUT'
    : status === 'PENDING' ? 'PENDING'
    : status === 'FAILED' ? 'FAILED'
    : status === 'CANCELLED' ? 'CANCELLED'
    // An expired attempt is a verification that never completed. The client has
    // no terminal verification state of its own, so it is reported as failed
    // rather than pending, or the page would wait forever for a popup that is
    // already gone.
    : 'FAILED'

  return {
    verificationStatus,
    verificationMode: 'CHARGE_AND_REFUND',
    verificationAmountMinor: attempt.amountMinor,
    activationStatus: granted ? 'ACTIVE' : status === 'CONFIRMED' ? 'PENDING' : 'NOT_STARTED',
    organisationStatus: granted ? 'ACTIVE' : status === 'CONFIRMED' ? 'PENDING' : 'NOT_STARTED',
    refundStatus: null,
  }
}

/**
 * Starts a payment, or returns the attempt already made for this key.
 *
 * The idempotency lookup comes first and is not an optimisation. A customer who
 * double-taps, or a client that retries after a dropped response, sends the same
 * key twice; without this the second request would open a second Paystack
 * transaction and both could be approved.
 */
export async function start(organisationId, accountEmail, input) {
  // Resolve a replay before checking quote expiry: a dropped response is not a new purchase.
  const priorSubscription = await repository.findSubscriptionByOrganisation(organisationId)
  if (priorSubscription) {
    const replay = await repository.findAttemptByIdempotencyKey(priorSubscription.id, input.idempotencyKey)
    if (replay) return present(replay)
  }
  const configured = await confirmedPaymentQuote(organisationId, input)
  const arrangement = input.arrangement ?? 'PAID'
  const { plan, amountMinor: subscriptionMinor } = amountFor(input.planCode, input.billingCycle)

  /**
   * A trial charges the verification amount, not the subscription price.
   * KES 50.00 verifies the chosen payment method and is refunded separately.
   * Pricing a trial from the plan would take a full subscription charge from
   * someone who agreed to fifty shillings.
   */
  const amountMinor = arrangement === 'ENTERPRISE_TRIAL'
    ? TRIAL_VERIFICATION_AMOUNT_MINOR
    : configured?.amountDueMinor ?? subscriptionMinor

  // The customer's own confirmation of the price. If it does not match, stop:
  // charging the server total here would silently take more than they agreed to.
  if (input.expectedAmountMinor !== amountMinor) {
    throw conflict('PRICE_CHANGED', 'The subscription price changed. Review the updated price before paying.')
  }

  if (arrangement === 'ENTERPRISE_TRIAL' && input.consent?.termsVersion !== trialOffer()?.terms.version) {
    throw conflict('CONSENT_TERMS_CHANGED', 'Review the current trial terms before paying.')
  }

  const methodState = quoteMethods(amountMinor).find((entry) => entry.method === input.method)
  if (!methodState?.available) {
    throw new AppError(
      'PAYMENT_METHOD_UNAVAILABLE',
      methodState?.reason ?? 'That payment method is not available.',
      409,
    )
  }

  const subscription = await currentSubscription(organisationId, plan, input.billingCycle)

  const existing = await repository.findAttemptByIdempotencyKey(subscription.id, input.idempotencyKey)
  if (existing) {
    // Same key means the same intent. Only a pending attempt is reusable;
    // a finished one means the client is replaying an old request, and the
    // honest answer is the attempt that exists.
    if (existing.status === 'PENDING' && !isExpired(existing)) return present(existing)
    if (existing.status === 'CONFIRMED') return present(existing)
    return present(existing)
  }

  const expiresAt = new Date(Date.now() + ATTEMPT_TTL_MS)
  // The reference is what Paystack and the callback URLs carry, so it must be
  // unique per attempt and safe in a URL.
  const reference = `${organisationId}-${input.idempotencyKey}`.replace(/[^A-Za-z0-9_-]/g, '').slice(0, 100)

  const attempt = await repository.createAttempt({
    subscriptionId: subscription.id,
    agreedRecurringMinor: configured?.breakdown.totalMinor ?? subscriptionMinor,
    method: input.method,
    // Recorded on the attempt, not inferred later. A zero-sum or KES 50 charge
    // is indistinguishable from a broken paid attempt without it, and support
    // cannot tell a verification from a sale by looking at the amount alone.
    arrangement,
    quoteId: input.quoteId,
    configurationQuoteId: configured?.id ?? null,
    ...(input.consent ? { consent: { ...input.consent, acceptedAt: new Date().toISOString() } } : {}),
    ...(configured ? { configurationSnapshot: configured } : {}),
    amountMinor,
    currency: CSS,
    idempotencyKey: input.idempotencyKey,
    providerReference: reference,
    expiresAt,
    phoneNumber: input.phoneNumber,
    tillNumber: input.tillNumber,
    status: 'PENDING',
  })

  if (attempt.replayed) return present(attempt)

  try {
    await initializeWithProvider({ attempt, reference, amountMinor, accountEmail, organisationId, input })
  } catch (error) {
    // A timeout, malformed provider response or DB write failure may follow a real charge.
    // Preserve the pending intent so a retry cannot create a duplicate.
    if (error.code !== 'PAYMENT_PROVIDER_ERROR') {
      throw new AppError('PAYMENT_INITIALIZATION_UNCONFIRMED', 'Check the existing payment before trying again.', 503)
    }
    // The attempt row stays, marked FAILED, so support can see what the
    // provider said. It is not reusable: a FAILED attempt has no access code,
    // so returning it to the client would look like a payment that cannot be
    // paid. The client is told the attempt is finished, and its next press
    // starts a new one.
    await repository.markAttemptFailed(attempt.id, error.code ?? 'PROVIDER_ERROR').catch(() => {})

    /**
     * A rejection from the provider means nothing was charged: it refused
     * before any transaction existed. Reporting that as "unconfirmed" makes
     * the client keep its idempotency key and replay it forever, and every
     * replay returns the dead attempt. The 4xx keeps the client's retry
     * honest -- it will submit again, and this time a new attempt is created.
     */
    throw new AppError(
      'PAYMENT_NOT_STARTED',
      error.message ?? 'We could not start that payment. Try again.',
      409,
      { details: { provider: error.details?.provider ?? 'paystack', reason: error.code ?? 'PROVIDER_ERROR' } },
    )
  }

  const stored = await repository.findAttempt(attempt.id)
  return present(stored)
}

function isExpired(attempt) {
  return attempt.expiresAt !== null && attempt.expiresAt.getTime() <= Date.now()
}

async function currentSubscription(organisationId, plan, billingCycle) {
  const existing = await repository.findSubscriptionByOrganisation(organisationId)

  // Already paying customers do not go through checkout again. Letting them
  // would take a second payment for a subscription that is already active.
  if (existing && ['ACTIVE', 'ACTIVE_TRIAL'].includes(existing.status)) {
    throw conflict('SUBSCRIPTION_ALREADY_ACTIVE', 'This subscription is already active.')
  }

  if (existing) {
    if (existing.plan.code !== plan.code || existing.billingCycle !== billingCycle) {
      throw conflict('QUOTE_CONFIRMATION_REQUIRED', 'Save the matching plan and billing cycle first.')
    }
    return existing
  }
  const planRow = await ensurePlanRow(plan)

  return repository.ensureSubscription(organisationId, planRow.id, billingCycle)
}

/**
 * Opens the provider transaction and stores the material the browser needs.
 *
 * Split out so the surrounding logic reads as "create, then initialise", and so
 * the failure path in `start` has one place to roll back from.
 */
async function initializeWithProvider({ attempt, reference, amountMinor, accountEmail, organisationId, input }) {
  const callbackUrl = `${env.frontendBaseUrl}/onboarding/payment/${organisationId}/${attempt.id}`

  /**
   * Mobile money takes the direct-charge path.
   *
   * The hosted checkout would redirect the customer away from STOXA and, for
   * M-PESA, never send the prompt the screen promises. A direct charge sends the
   * STAN push to the phone and leaves the customer on our page, watching the
   * attempt confirm.
   *
   * Till uses the same endpoint with provider mptill and its business account,
   * never the personal phone field.
   */
  if (input.method === 'MPESA' || input.method === 'MPESA_TILL') {
    await chargeMobileMoney({
      email: accountEmail,
      amountMinor,
      currency: CSS,
      reference,
      phone: input.method === 'MPESA' ? input.phoneNumber : undefined,
      tillNumber: input.method === 'MPESA_TILL' ? input.tillNumber : undefined,
      metadata: { organisationId, paymentId: attempt.id, method: input.method },
    })

    // A charge has no access code — there is nothing to open in the browser.
    return null
  }

  if (input.method === 'PESALINK') {
    const data = await chargeBankTransfer({
      email: accountEmail, amountMinor, currency: CSS, reference,
      metadata: { organisationId, paymentId: attempt.id, method: input.method },
    })
    await repository.attachBankTransferMaterial(attempt.id, bankTransferMaterial(data, reference))
    return data
  }

  const data = await initializeTransaction({
    email: accountEmail,
    amountMinor,
    currency: CSS,
    reference,
    channels: paystackChannels[input.method],
    callbackUrl,
    metadata: {
      organisationId,
      paymentId: attempt.id,
      method: input.method,
      // Paystack expects these as strings in metadata.
      phone: input.phoneNumber ?? undefined,
      till: input.tillNumber ?? undefined,
    },
  })

  await repository.attachProviderMaterial(attempt.id, {
    accessCode: data?.access_code ?? null,
    checkoutUrl: data?.authorization_url ?? null,
  })

  return data
}

/**
 * Reads an attempt for the status page.
 *
 * A pending attempt is re-checked with the provider, so a payment approved in
 * the Paystack window is confirmed even if the callback never arrives. This is
 * the only place a customer's money becomes a confirmed subscription, and it
 * depends on the provider's answer, not the browser's.
 */
/**
 * `force` skips the poll throttle.
 *
 * Used when the browser reports the popup just closed — a decline or a success.
 * At that moment the answer has changed and waiting out the interval would show
 * the customer a stale "pending" for several more seconds, on the one request
 * where they are watching.
 */
export async function status(paymentId, organisationId, { force = false } = {}) {
  const attempt = await repository.findAttemptWithOrganisation(paymentId)

  // Same response whether the attempt is missing or belongs to someone else, so
  // payment ids cannot be probed.
  if (!attempt || attempt.subscription.organisationId !== organisationId) {
    throw notFound('PAYMENT_NOT_FOUND', 'We could not find that payment.')
  }

  /**
   * A pending attempt is re-checked at most once per interval.
   *
   * The page polls every five seconds and every poll lands here. Asking the
   * provider each time produced hundreds of calls for one payment, and the
   * provider answers for a transaction the customer has not touched yet, so
   * most of those calls say nothing new. Inside the window the answer comes
   * from our own row.
   */
  if (['PENDING', 'CONFIRMED'].includes(attempt.status) && attempt.providerReference) {
    const checkedAt = attempt.lastCheckedAt?.getTime() ?? 0
    if (!force && Date.now() - checkedAt < RECONCILE_INTERVAL_MS) return present(attempt)

    return reconcile(attempt)
  }

  return present(attempt)
}

/**
 * Supplies the OTP a charge is waiting on.
 *
 * Only a pending direct charge can be waiting for one: a hosted transaction
 * collects details in Paystack's own popup, and a finished attempt has nothing
 * left to authorise. Both are refused here rather than forwarded, so a stale
 * page cannot push an OTP at a charge that no longer exists.
 */
export async function submitOtp(paymentId, organisationId, otp) {
  const attempt = await repository.findAttemptWithOrganisation(paymentId)

  if (!attempt || attempt.subscription.organisationId !== organisationId) {
    throw notFound('PAYMENT_NOT_FOUND', 'We could not find that payment.')
  }

  if (attempt.status !== 'PENDING') {
    throw conflict('PAYMENT_NOT_PENDING', 'That payment is no longer waiting for a code.')
  }

  if (!['MPESA', 'MPESA_TILL'].includes(attempt.method) || attempt.accessCode) {
    throw conflict('OTP_NOT_REQUIRED', 'That payment does not need a code.')
  }

  if (isExpired(attempt)) {
    const expired = await repository.markAttemptExpired(attempt.id)
    return present(expired)
  }

  await submitChargeOtp({ reference: attempt.providerReference, otp })

  // Paystack's answer to the OTP says the charge moved, not that it succeeded.
  // The caller re-reads status, which is where success is decided.
  return present(await repository.findAttempt(attempt.id))
}

async function reconcile(attempt) {
  // Expiry closes checkout, not the possibility of money settling later.
  // Webhooks still verify late settlements instead of discarding a real payment.
  /**
   * A direct charge and a hosted transaction are looked up through different
   * endpoints, and neither knows the other's references. Asking the wrong one
   * returns an error that would be mistaken for a provider hiccup, leaving the
   * attempt pending forever.
   */
  let data
  try {
    // Preserve reconciliation for legacy hosted Till attempts that have an access code.
    data = (attempt.method === 'MPESA' || attempt.method === 'MPESA_TILL') && !attempt.accessCode
      ? await chargeStatus(attempt.providerReference)
      : await verifyTransaction(attempt.providerReference)
    if (data?.status === 'success' && ['MPESA', 'MPESA_TILL'].includes(attempt.method) && !attempt.accessCode) {
      data = await verifyTransaction(attempt.providerReference)
    }
  } catch {
    // A provider hiccup must not change the payment's state in our database.
    // The customer sees the attempt as still pending and can check again.
    return present(attempt)
  }

  const providerStatus = String(data?.status ?? '').toLowerCase()

  if (providerStatus === 'success') {
    assertSettlement(attempt, data)

    const confirmedAt = attempt.confirmedAt ?? new Date(data.paid_at)
    const confirmed = await repository.markAttemptConfirmed(attempt.id, confirmedAt)

    await saveVerifiedAuthorization(attempt, data)

    const periodStart = confirmedAt
    const periodEnd = addBillingPeriod(periodStart, attempt.billingCycle)

    /**
     * A confirmed attempt does not always own a subscription.
     *
     * Trial verification confirms a payment before any subscription exists, and a
     * subscription is nullable on the attempt for exactly that case. Activating
     * an undefined id would throw inside the catch and leave the payment
     * confirmed with nothing activated, which looks identical to a failed
     * activation when someone reads the logs later.
     */
    /**
     * A verified trial charge grants the trial; a verified sale activates the
     * subscription.
     *
     * Until this branch existed, a trial that took KES 50.00 confirmed the
     * payment and then granted nothing: the code only knew how to activate a
     * paid subscription, so the customer paid, the attempt said CONFIRMED, and
     * the workspace stayed closed. That is the one failure mode worth more than
     * the money involved, so it is handled before anything else and its errors
     * are not swallowed -- a charge that succeeded must not leave the trial
     * silently un-granted.
     */
    if (attempt.subscriptionId && attempt.arrangement === 'ENTERPRISE_TRIAL') {
      assertTrialConsent(attempt)
      const offer = trialOffer()
      /**
       * Only grant what is still being offered. If the switch was turned off
       * between the charge and the confirmation, the honest outcome is a
       * confirmed payment and no trial, recorded as such, rather than a trial
       * the product has withdrawn.
       */
      if (offer) {
        // A payment initiated under older trial terms needs manual review.
        // Granting the current one-month term against a five-month consent
        // would silently change the agreement after the charge succeeded.
        if (attempt.consent.termsVersion !== offer.terms.version) {
          throw conflict('TRIAL_TERMS_CHANGED', 'Payment was verified under earlier trial terms. Contact support; do not pay again.')
        }
        await repository.activateTrial(attempt.subscriptionId, {
          trialEndsAt: trialEndsAtFrom(confirmedAt),
          trialOfferId: `enterprise-trial-${attempt.consent.termsVersion}`,
          trialTermsVersion: attempt.consent.termsVersion,
          verificationPaymentId: attempt.id,
          configurationSnapshot: attempt.configurationSnapshot,
        })
      } else {
        throw conflict('TRIAL_WITHDRAWN', 'Payment was verified but the trial requires support review. Do not pay again.')
      }
      return present(await repository.findAttempt(attempt.id) ?? confirmed)
    }

    if (attempt.subscriptionId) {
      await repository
        .activateSubscription(attempt.subscriptionId, { periodStart, periodEnd, paymentId: attempt.id, configurationSnapshot: attempt.configurationSnapshot })
    }

    return present(confirmed)
  }

  /**
   * `abandoned` is not a failure.
   *
   * Paystack reports a transaction as abandoned as soon as it exists and has no
   * completed charge — which is true of every transaction between `initialize`
   * and the customer opening the popup. Treating it as terminal failed the
   * payment seconds after it was created, before the customer could pay: they
   * landed on the status page and it already said failed.
   *
   * It is the normal resting state of an unpaid attempt, so it is left pending
   * and the expiry handles the case where the customer never returns.
   */
  if (attempt.status !== 'CONFIRMED' && ['failed', 'reversed'].includes(providerStatus)) {
    // Support-only detail: never expose provider text verbatim in the browser.
    const reason = [data?.gateway_response, data?.message]
      .find(value => typeof value === 'string' && value.trim())?.trim() ?? providerStatus.toUpperCase()
    const failed = await repository.markAttemptFailed(attempt.id, reason.slice(0, 200))
    return present(failed)
  }

  if (attempt.status !== 'CONFIRMED' && isExpired(attempt)) {
    return present(await repository.markAttemptExpired(attempt.id))
  }

  // Still pending. The timestamp stops the next poll from asking again
  // immediately, whatever the provider answered.
  await repository.touchAttemptChecked(attempt.id)

  return present(attempt)
}

/**
 * Applies a provider webhook.
 *
 * Kept in the service rather than the controller so the same rules govern both
 * paths: a webhook is only ever a hint to re-verify, never a claim to trust.
 */
export async function handleWebhook(reference) {
  const attempt = await repository.findAttemptByProviderReference(reference)
  if (!attempt) return { handled: false }

  // Reuse the same reconciliation the status page uses, so a webhook and a page
  // refresh cannot disagree about whether a payment succeeded.
  await reconcile(attempt)
  return { handled: true }
}

export async function quoteForOrganisation(organisationId, input) {
  const configured = await confirmedPaymentQuote(organisationId, input)
  const result = quote(input)
  if (!configured) return result
  result.configurationQuoteId = configured.id
  result.amountMinor = configured.amountDueMinor
  result.methods = quoteMethods(result.amountMinor)
  if (result.trial) result.trial.recurringAmountMinor = configured.breakdown.totalMinor
  return result
}
