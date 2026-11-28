export const minimumPasswordLength = 8
export const maximumPasswordLength = 128
export const passwordRequirements = 'Use at least 8 characters, including an uppercase letter, a lowercase letter, a number, and a symbol.'

export function meetsPasswordRequirements(password) {
  return [...password].length >= minimumPasswordLength && /\p{Lu}/u.test(password) && /\p{Ll}/u.test(password) &&
    /\p{Nd}/u.test(password) && /[\p{P}\p{S}]/u.test(password)
}

export function validatePassword({ password = '', confirmPassword = '' }) {
  const errors = {}
  const passwordLength = [...password].length

  if (passwordLength < minimumPasswordLength) errors.password = `Enter at least ${minimumPasswordLength} characters.`
  else if (!meetsPasswordRequirements(password)) errors.password = 'Your password must include both letter cases, a number, and a symbol.'
  else if (passwordLength > maximumPasswordLength) errors.password = `Use no more than ${maximumPasswordLength} characters.`
  if (!confirmPassword) errors.confirmPassword = 'Confirm your password.'
  else if (confirmPassword !== password) errors.confirmPassword = 'Passwords don’t match.'

  return errors
}
