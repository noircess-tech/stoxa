import { env } from '../../config/env.js'

/**
 * Single seam for delivering a verification code. Sprint 01 has no mail
 * provider, so the development implementation writes the code to the log and
 * also hands it to a test-only inbox (never in production).
 *
 * Replacing this module's `deliverCode` with an email call is the only change
 * needed when a transport exists.
 */
const testInbox = new Map()

export function deliverCode(email, code, challengeId) {
  if (env.isProduction) {
    // No transport is configured in production; failing loudly is safer than
    // silently accepting a registration the user can never complete.
    throw new Error('No email transport configured for verification codes.')
  }

  testInbox.set(challengeId, { email, code, issuedAt: Date.now() })

  if (env.logVerificationCodes) {
    console.log(`[dev] verification code for ${email}: ${code}`)
  }
}

/** Test-only helper. Never imported by application code. */
export function readDeliveredCode(challengeId) {
  return testInbox.get(challengeId)?.code ?? null
}

export function clearDeliveredCodes() {
  testInbox.clear()
}
