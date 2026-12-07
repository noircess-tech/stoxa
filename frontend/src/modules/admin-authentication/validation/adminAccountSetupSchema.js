import { validatePassword } from '../../authentication/validation/passwordSchema.js'
import { usernameHint, validUsername } from '../../authentication/validation/usernameSchema.js'

export function validateAdminAccountSetup(values) {
  const errors = validatePassword(values)
  const phoneNumber = values.phoneNumber?.trim() ?? ''
  const digits = phoneNumber.replace(/\D/g, '').length
  if (!values.firstName?.trim()) errors.firstName = 'Enter your first name.'
  if (!values.lastName?.trim()) errors.lastName = 'Enter your last name.'
  if (!validUsername(values.username)) errors.username = usernameHint
  if (!/^\+?[\d ()-]+$/.test(phoneNumber) || digits < 7 || digits > 15) {
    errors.phoneNumber = 'Enter a valid phone number.'
  }
  if (!values.jobTitle?.trim()) errors.jobTitle = 'Enter your job title.'
  return errors
}
