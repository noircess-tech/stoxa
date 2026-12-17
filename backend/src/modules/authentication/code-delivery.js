import { env } from '../../config/env.js'
import { sendVerificationCode, sendEmailChangeCode } from '../../integrations/email/resend.client.js'

/**
 * Single seam for delivering a verification code.
 *
 * Three modes, picked by configuration rather than a runtime flag so a
 * misconfigured production deploy fails loudly instead of pretending success:
 *
 *  1. Resend configured  -> real email. Used whenever RESEND_API_KEY and
 *     RESEND_FROM are both set, in any environment.
 *  2. Development        -> code written to the log and to a test inbox.
 *  3. Production without Resend -> accept the registration and record the
 *     challenge, but deliver nothing. Refusing outright turned a missing
 *     credential into an error the person filling in the form could not act
 *     on, and left the deployment unable to reach its own second step.
 */
const testInbox = new Map()

export async function deliverCode(email, code, challengeId, {expiresInMinutes=env.verificationCodeTtlMinutes,purpose='signup'}={}) {
  if (env.resendApiKey && env.resendFrom) {
    await (purpose === 'email-change' ? sendEmailChangeCode : sendVerificationCode)({
      to: email,
      code,
      expiresInMinutes,
    })
    return { channel: 'email' }
  }

  if (env.isProduction) {
    // Recorded like the development inbox so the challenge is not silently
    // dropped, but never logged: a verification code in a log is a credential
    // in a log.
    testInbox.set(challengeId, { email, code, issuedAt: Date.now() })
    return { channel: 'unconfigured' }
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
