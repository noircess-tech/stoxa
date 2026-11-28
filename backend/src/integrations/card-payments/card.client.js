import { env } from '../../config/env.js'
import { AppError } from '../../utils/AppError.js'

/**
 * Thin Paystack client.
 *
 * Only three calls are used, all server-to-server with the secret key. Nothing
 * in this file is reachable from a browser, and the secret key is never placed
 * in a response — the customer-facing material is the access code and the
 * hosted URL, both of which Paystack intends to be public.
 */

const TIMEOUT_MS = 20_000

function assertConfigured() {
  if (!env.paystackSecretKey) {
    // 501 rather than a generic 500: the client treats 501 as "online payments
    // are not available yet" and shows a sensible message instead of an error.
    throw new AppError(
      'PAYMENTS_NOT_CONFIGURED',
      'Online payments are not available yet.',
      501,
    )
  }
}

async function call(path, { method = 'GET', body } = {}) {
  assertConfigured()

  const response = await fetch(`${env.paystackBaseUrl}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${env.paystackSecretKey}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })

  const payload = await response.json().catch(() => null)

  // Paystack answers 200 with status:false for logical failures, so the HTTP
  // code alone is not enough to know whether the call worked.
  if (!response.ok || payload?.status !== true) {
    const message = typeof payload?.message === 'string' ? payload.message : 'Payment provider rejected the request.'
    throw new AppError('PAYMENT_PROVIDER_ERROR', message, 502, {
      details: { provider: 'paystack', httpStatus: response.status },
    })
  }

  return payload.data
}

/**
 * Starts a transaction.
 *
 * `channels` is narrowed to the one method the customer picked. Without it
 * Paystack shows its own multi-channel checkout, which is not what the STOXA
 * screen has already promised.
 */
export function initializeTransaction({ email, amountMinor, currency, reference, channels, callbackUrl, metadata }) {
  return call('/transaction/initialize', {
    method: 'POST',
    body: {
      email,
      amount: amountMinor,
      currency,
      reference,
      channels,
      callback_url: callbackUrl,
      metadata,
    },
  })
}

/**
 * Authoritative status lookup.
 *
 * This is the only thing that may mark an attempt CONFIRMED. A redirect back
 * from the browser proves nothing — anyone can navigate to the callback URL.
 */
export function verifyTransaction(reference) {
  return call(`/transaction/verify/${encodeURIComponent(reference)}`)
}
