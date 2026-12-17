import { typeCheckFailed } from './validation.js'

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const phonePattern = /^\+?[\d ()-]+$/
const usernamePattern = /^[a-z\d][a-z\d._-]{2,29}$/
const usernameError = 'Enter a username with 3–30 characters that starts with a letter or number.'

// Mirrors frontend/src/modules/authentication/validation/registerSchema.js
export const minimumPasswordLength = 8
export const maximumPasswordLength = 128

function text(value) {
  return typeof value === 'string' ? value.trim() : ''
}

export function isPasswordAcceptable(password) {
  if (typeof password !== 'string') return false
  const length = [...password].length
  return length >= minimumPasswordLength &&
    length <= maximumPasswordLength &&
    /\p{Lu}/u.test(password) &&
    /\p{Ll}/u.test(password) &&
    /\p{Nd}/u.test(password) &&
    /[\p{P}\p{S}]/u.test(password)
}

export function isEmail(value) {
  return emailPattern.test(value)
}

/**
 * Client sends { username, firstName, lastName, email, phoneNumber, password,
 * termsAccepted }. Confirm password is intentionally not sent — it is a
 * client-side concern.
 *
 * Field-level failures are reported under the same keys the form uses so the
 * UI can highlight the input instead of showing a generic banner.
 */
export function parseSignup(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()

  const username = text(body.username).toLowerCase()
  const firstName = text(body.firstName)
  const lastName = text(body.lastName)
  const email = text(body.email).toLowerCase()
  const phoneNumber = text(body.phoneNumber)
  const password = typeof body.password === 'string' ? body.password : ''

  const fields = {}
  if (!usernamePattern.test(username)) fields.username = usernameError

  if (firstName === '' || firstName.length > 100) fields.firstName = 'Enter your first name.'
  if (lastName === '' || lastName.length > 100) fields.lastName = 'Enter your last name.'
  if (!isEmail(email) || email.length > 254) fields.email = 'Enter a valid email address.'

  const digits = phoneNumber.replace(/\D/g, '')
  if (!phonePattern.test(phoneNumber) || digits.length < 7 || digits.length > 15) {
    fields.phoneNumber = 'Enter a valid phone number.'
  }

  if (!isPasswordAcceptable(password)) {
    fields.password = 'Your password must include both letter cases, a number, and a symbol.'
  }

  if (body.termsAccepted !== true) fields.termsAccepted = 'Accept the Terms and Conditions to continue.'

  if (Object.keys(fields).length > 0) return { ok: false, fields }

  return {
    ok: true,
    value: { username, firstName, lastName, email, phoneNumber, password, termsAcceptedAt: new Date() },
  }
}

export function parseChallengeId(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()
  const challengeId = text(body.challengeId)
  if (challengeId === '' || challengeId.length > 64) return typeCheckFailed()
  return { ok: true, value: { challengeId } }
}

export function parseVerification(body) {
  if (typeof body !== 'object' || body === null) return typeCheckFailed()
  const challengeId = text(body.challengeId)
  const code = text(body.code)
  if (challengeId === '' || challengeId.length > 64) return typeCheckFailed()
  if (!/^\d{6}$/.test(code)) {
    return { ok: false, fields: { code: 'Enter all six digits.' } }
  }
  return { ok: true, value: { challengeId, code } }
}

/**
 * Sign-in is intentionally validated far more loosely than signup.
 *
 * Signup tells the user their password is too short or missing a symbol, because
 * they are choosing one. Signed-in users are being checked, not coached: the
 * only question is whether the pair matches an account. Rejecting a malformed
 * email here with a field error would also leak that nothing was compared, and
 * the password rules have changed over time — an account created under older
 * rules must still be able to sign in.
 *
 * So this only guards against shapes that cannot be a real credential, and caps
 * the length so a huge body cannot force an expensive scrypt run.
 */
export function parseSignIn(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return typeCheckFailed()

  const field = Object.hasOwn(body, 'username') ? 'username' : 'email'
  const identifier = text(body[field]).toLowerCase()
  const password = typeof body.password === 'string' ? body.password : ''
  const fields = {}
  if (field === 'username' && !usernamePattern.test(identifier) && !(isEmail(identifier) && identifier.length <= 254)) {
    fields.username = 'Enter your username or registered email address.'
  }
  if (field === 'email' && (!identifier || identifier.length > 254)) fields.email = 'Enter your registered email address.'
  if (!password) fields.password = 'Enter your password.'
  if (Object.keys(fields).length) return { ok: false, fields }
  if ([...password].length > maximumPasswordLength) return typeCheckFailed()
  return { ok: true, value: { [field]: identifier, password } }
}

export function parseChangePassword(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return typeCheckFailed()
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
  const password = typeof body.password === 'string' ? body.password : ''
  const fields = {}
  if (!currentPassword) fields.currentPassword = 'Enter your current password.'
  if (!isPasswordAcceptable(password)) {
    fields.password = 'Your password must include both letter cases, a number, and a symbol.'
  }
  if (Object.keys(fields).length) return { ok: false, fields }
  return { ok: true, value: { currentPassword, password } }
}

export function parseProfile(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return typeCheckFailed()
  const value = { firstName: text(body.firstName), lastName: text(body.lastName), phoneNumber: text(body.phoneNumber) }
  const fields = {}
  if (Object.hasOwn(body, 'username')) {
    value.username = text(body.username).toLowerCase()
    if (!usernamePattern.test(value.username)) fields.username = usernameError
  }
  if (Object.hasOwn(body, 'jobTitle')) {
    if (typeof body.jobTitle !== 'string' || body.jobTitle.trim().length > 100) fields.jobTitle = 'Enter a job title of at most 100 characters.'
    else value.jobTitle = body.jobTitle.trim()
  }
  for (const field of ['firstName', 'lastName']) {
    if (!value[field] || value[field].length > 100) fields[field] = 'Enter a name of at most 100 characters.'
  }
  const digits = value.phoneNumber.replace(/\D/g, '')
  if (!phonePattern.test(value.phoneNumber) || digits.length < 7 || digits.length > 15) fields.phoneNumber = 'Enter a valid phone number.'
  return Object.keys(fields).length ? { ok: false, fields } : { ok: true, value }
}
