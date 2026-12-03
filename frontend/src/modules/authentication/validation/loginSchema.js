import { validUsername } from './usernameSchema.js'

export function validateLogin(values) {
  const errors = {}
  const identifier = values.username?.trim() ?? ''
  if (!identifier) {
    errors.username = 'Enter your username.'
  } else if (!validUsername(identifier) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identifier)) {
    errors.username = 'Enter your username or registered email.'
  }
  if (!values.password) errors.password = 'Enter your password.'

  return errors
}
