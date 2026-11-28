import { validatePassword } from './passwordSchema.js'

export function validateOwnerRegistration(values) {
  const errors = {}
  const phoneNumber = values.phoneNumber?.trim() ?? ''
  const phoneDigits = phoneNumber.replace(/\D/g, '').length

  if (!values.firstName?.trim()) errors.firstName = 'Enter your first name.'
  if (!values.lastName?.trim()) errors.lastName = 'Enter your last name.'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email?.trim() ?? '')) {
    errors.email = 'Enter a valid email address.'
  }
  if (!/^\+?[\d ()-]+$/.test(phoneNumber) || phoneDigits < 7 || phoneDigits > 15) {
    errors.phoneNumber = 'Enter a valid phone number.'
  }

  Object.assign(errors, validatePassword(values))

  if (!values.termsAccepted) errors.termsAccepted = 'Accept the Terms and Conditions to continue.'

  return errors
}
