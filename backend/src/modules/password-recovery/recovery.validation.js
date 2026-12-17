import { isEmail, isPasswordAcceptable } from '../authentication/auth.validation.js'
import { typeCheckFailed } from '../authentication/validation.js'

/**
 * Recovery accepts an email and nothing else to start.
 *
 * The address is normalised the same way signup and sign-in normalise it, so an
 * address that worked at sign-in also matches here.
 */
export function parseRecoveryRequest(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  if (!isEmail(email) || email.length > 254) {
    return { ok: false, fields: { email: 'Enter the email address you registered with.' } }
  }

  return { ok: true, value: { email } }
}

export function parseRecoveryResend(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()
  const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : ''
  if (challengeId === '' || challengeId.length > 64) return typeCheckFailed()
  return { ok: true, value: { challengeId } }
}

export function parseRecoveryVerify(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()

  const challengeId = typeof body.challengeId === 'string' ? body.challengeId.trim() : ''
  const code = typeof body.code === 'string' ? body.code.trim() : ''

  if (challengeId === '' || challengeId.length > 64) return typeCheckFailed()
  if (!/^\d{6}$/.test(code)) return { ok: false, fields: { code: 'Enter all six digits.' } }

  return { ok: true, value: { challengeId, code } }
}

/**
 * The final step.
 *
 * The password rules are the same ones signup enforces, deliberately: a reset
 * must not be a way to install a weaker password than signup would accept.
 */
export function parseRecoveryComplete(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()

  const resetToken = typeof body.resetToken === 'string' ? body.resetToken.trim() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (resetToken === '' || resetToken.length > 256) return typeCheckFailed()

  if (!isPasswordAcceptable(password)) {
    return {
      ok: false,
      fields: { password: 'Your password must include both letter cases, a number, and a symbol.' },
    }
  }

  return { ok: true, value: { resetToken, password } }
}
