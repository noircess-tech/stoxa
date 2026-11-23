export const registrationSteps = [
  { id: 'account', label: 'Create account' },
  { id: 'verify', label: 'Verify email' },
  { id: 'organisation', label: 'Register organisation' },
  { id: 'plan', label: 'Choose plan' },
]

export const accountFields = [
  { name: 'firstName', label: 'First name', autoComplete: 'given-name' },
  { name: 'lastName', label: 'Last name', autoComplete: 'family-name' },
  { name: 'email', label: 'Email address', type: 'email', autoComplete: 'email' },
  { name: 'phoneNumber', label: 'Phone number', type: 'tel', autoComplete: 'tel' },
  { name: 'password', label: 'Password', type: 'password', autoComplete: 'new-password' },
]

export const organisationFields = [
  { name: 'name', label: 'Organisation name', autoComplete: 'organization' },
  { name: 'type', label: 'Organisation type', placeholder: 'e.g. Limited company' },
  { name: 'industry', label: 'Industry', placeholder: 'e.g. Retail' },
  { name: 'countryCode', label: 'Country code', placeholder: 'e.g. KE', maxLength: 2, autoComplete: 'country' },
  { name: 'businessEmail', label: 'Business email', type: 'email', autoComplete: 'email' },
  { name: 'businessPhone', label: 'Business phone', type: 'tel', autoComplete: 'tel' },
  { name: 'businessAddress', label: 'Business address', autoComplete: 'street-address' },
  { name: 'registrationNumber', label: 'Registration number', optional: true },
  { name: 'taxIdentificationNumber', label: 'Tax identification number', optional: true },
]

export const initialRegistration = {
  account: null,
  challenge: null,
  emailVerified: false,
  organisation: null,
  selectedPlan: null,
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const codeLifetime = 10 * 60 * 1000

function validate(fields, values) {
  const errors = {}
  for (const field of fields) {
    const value = (values[field.name] ?? '').trim()
    if (!value && !field.optional) {
      errors[field.name] = 'Enter ' + field.label.toLowerCase() + '.'
    } else if (value && field.type === 'email' && !emailPattern.test(value)) {
      errors[field.name] = 'Enter a valid email address.'
    } else if (value && field.type === 'tel' && !/^(?=.*\d)\+?[\d ()-]+$/.test(value)) {
      errors[field.name] = 'Enter a valid phone number.'
    }
  }
  return errors
}

function issueChallenge(previous, now) {
  const next = previous ? Number(previous.code) + 1 : 482931
  return { code: String(next > 999999 ? 100000 : next), expiresAt: now + codeLifetime }
}

export function createPreviewAccount(state, values, now = Date.now()) {
  const errors = validate(accountFields, values)
  if (!values.termsAccepted) errors.termsAccepted = 'Confirm terms acceptance to continue.'
  if (Object.keys(errors).length) return { errors }

  const account = {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phoneNumber: values.phoneNumber.trim(),
    termsAccepted: true,
  }
  const sameAccount = account.email.toLowerCase() === state.account?.email.toLowerCase()
  return {
    state: {
      ...initialRegistration,
      account,
      challenge: issueChallenge(state.challenge, now),
      organisation: sameAccount ? state.organisation : null,
    },
  }
}

export function resendPreviewCode(state, now = Date.now()) {
  if (!state.account) return { errors: { code: 'Start with account creation.' } }
  return {
    state: { ...state, challenge: issueChallenge(state.challenge, now), emailVerified: false, selectedPlan: null },
  }
}

export function verifyPreviewEmail(state, code, now = Date.now()) {
  if (!/^\d{6}$/.test(code)) return { errors: { code: 'Enter all six digits.' } }
  if (!state.challenge || now >= state.challenge.expiresAt) {
    return { errors: { code: 'This code has expired. Request a new one.' } }
  }
  if (state.emailVerified) return { errors: { code: 'This code has already been used. Request a new one.' } }
  if (code !== state.challenge.code) return { errors: { code: 'That code does not match. Try again.' } }
  return { state: { ...state, emailVerified: true } }
}

export function registerPreviewOrganisation(state, values) {
  if (!state.emailVerified) return { errors: { form: 'Verify your email to continue.' } }
  const errors = validate(organisationFields, values)
  const countryCode = (values.countryCode ?? '').trim().toUpperCase()
  if (countryCode && !/^[A-Z]{2}$/.test(countryCode)) {
    errors.countryCode = 'Enter a two-letter country code, such as KE.'
  }
  if (Object.keys(errors).length) return { errors }
  const organisation = Object.fromEntries(
    organisationFields.map(({ name }) => [name, (values[name] ?? '').trim()]),
  )
  return { state: { ...state, organisation: { ...organisation, countryCode }, selectedPlan: null } }
}

export function firstAvailableStep(state) {
  if (!state.account) return 'account'
  if (!state.emailVerified) return 'verify'
  if (!state.organisation) return 'organisation'
  return 'plan'
}
