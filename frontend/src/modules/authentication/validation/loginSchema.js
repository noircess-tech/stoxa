export function validateLogin(values) {
  const errors = {}
  const email = values.email?.trim() ?? ''

  if (!email) errors.email = 'Enter your username.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter the email you registered with.'

  if (!values.password) errors.password = 'Enter your password.'

  return errors
}
