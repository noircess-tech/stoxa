import { validUsername } from '../../authentication/validation/usernameSchema.js'

export function validateAdminIdentifier(values) {
  const identifier = values.identifier?.trim() ?? ''
  const errors = {}
  if (!identifier) errors.identifier = 'Enter your username or email.'
  else if (!validUsername(identifier) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    errors.identifier = 'Enter a valid username or email.'
  }
  return errors
}

export function validateAdminLogin(values) {
  const errors = validateAdminIdentifier(values)
  if (!values.password) errors.password = 'Enter your password.'
  return errors
}
