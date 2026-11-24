export const minimumPasswordLength = 8
export const maximumPasswordLength = 128
export const passwordRequirements = 'Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.'

export function meetsPasswordRequirements(password) {
  return [...password].length >= minimumPasswordLength && /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password) &&
    /\p{Nd}/u.test(password) && /[\p{P}\p{S}]/u.test(password)
}

export function validateOwnerRegistration(values) {
  const errors = {}
  const password = values.password ?? ''
  const confirmation = values.confirmPassword ?? ''
  const passwordLength = [...password].length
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

  if (passwordLength < minimumPasswordLength) errors.password = `Enter at least ${minimumPasswordLength} characters.`
  else if (!meetsPasswordRequirements(password)) errors.password = 'Your password must include both letter cases, a number, and a symbol.'
  else if (passwordLength > maximumPasswordLength) errors.password = `Use no more than ${maximumPasswordLength} characters.`
  if (!confirmation) errors.confirmPassword = 'Confirm your password.'
  else if (confirmation !== password) errors.confirmPassword = 'Passwords don’t match.'

  if (!values.termsAccepted) errors.termsAccepted = 'Accept the Terms and Conditions to continue.'

  return errors
}
