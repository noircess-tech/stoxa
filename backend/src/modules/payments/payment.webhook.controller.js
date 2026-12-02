import { reconcileInvoiceReference } from '../subscriptions/billing-lifecycle.service.js'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { env } from '../../config/env.js'
import * as service from './payment.service.js'

/**
 * Paystack webhook.
 *
 * Two things are deliberate here:
 *
 *  1. The signature is checked over the RAW body. Re-serialising parsed JSON
 *     changes key order and whitespace, so a valid signature would fail — which
 *     is why this route is mounted with express.raw before the JSON parser.
 *
 *  2. A valid signature is treated as a hint, not as proof of payment. It says
 *     the provider sent this, not that the money arrived. The handler looks up
 *     the attempt and re-verifies with the provider, so a forged or replayed
 *     body cannot activate a subscription.
 */
export async function handle(request, response) {
  if (!env.paystackSecretKey) {
    // Nothing to authenticate against; refuse rather than accept unsigned input.
    return response.status(503).json({ status: 'unconfigured' })
  }

  const signature = request.get('x-paystack-signature')
  if (typeof signature !== 'string' || signature === '') {
    return response.status(401).json({ status: 'unsigned' })
  }

  const expected = createHmac('sha512', env.paystackSecretKey)
    .update(request.body)
    .digest('hex')

  const received = Buffer.from(signature.trim())
  const want = Buffer.from(expected)
  if (received.length !== want.length || !timingSafeEqual(received, want)) {
    return response.status(401).json({ status: 'bad-signature' })
  }

  let event
  try {
    event = JSON.parse(request.body.toString('utf8'))
  } catch {
    return response.status(400).json({ status: 'bad-payload' })
  }

  const reference = event?.data?.reference
  if (event?.event === 'charge.success' && typeof reference === 'string') {
    // Answered 200 even when the lookup finds nothing: the provider retries on
    // failure, and an unknown reference will never become known.
    if (reference.startsWith('stoxa-bill-')) await reconcileInvoiceReference(reference)
    else await service.handleWebhook(reference)
  }

  return response.status(200).json({ status: 'ok' })
}
