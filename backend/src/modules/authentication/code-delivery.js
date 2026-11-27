import { env } from '../../config/env.js'
import { sendVerificationCode } from '../../integrations/email/resend.client.js'

/**
 * Single seam for delivering a verification code.
 *
 * Three modes, picked by configuration rather than a runtime flag so a
 * misconfigured production deploy fails loudly instead of pretending success:
 *
 *  1. Resend configured  -> real email. Used whenever RESEND_API_KEY and
 *     RESEND_FROM are both set, in any environment.
 *  2. Development        -> code written to the log and to a test inbox.
 *  3. Production without Resend -> throw. Creating an account nobody can
 *     verify is worse than refusing the signup.
 */
const testInbox = new Map()

export async function deliverCode(email, code, challengeId) {
  if (env.resendApiKey && env.resendFrom) {
    await sendVerificationCode({
      to: email,
      code,
      expiresInMinutes: env.verificationCodeTtlMinutes,
    })
    return { channel: 'email' }
  }

  if (env.isProduction) {
    throw new Error(
      'No email transport configured. Set RESEND_API_KEY and RESEND_FROM before enabling signup in production.',
    )
  }

  // Recorded for tests regardless of the log setting.
  testInbox.set(challengeId, { email, code, issuedAt: Date.now() })

  if (env.logVerificationCodes) {
    console.log(`[dev] verification code for ${email}: ${code}`)
  }

  return { channel: 'log' }
}

/** Test-only helper. Never imported by application code. */
export function readDeliveredCode(challengeId) {
  return testInbox.get(challengeId)?.code ?? null
}

export function clearDeliveredCodes() {
  testInbox.clear()
}
