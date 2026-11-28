export function validateLogin(values) {
  const errors = {}
  const email = values.email?.trim() ?? ''

  if (!email) errors.email = 'Enter your email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = 'Enter a valid email address.'

  if (!values.password) errors.password = 'Enter your password.'

  return errors
}
