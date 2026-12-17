export const emptyUserInvite = {
  firstName: '',
  lastName: '',
  email: '',
  username: '',
  roleId: '',
  departmentId: '',
  businessUnitId: '',
}

export function validateUserInvite(values) {
  const errors = {}
  if (!values.firstName?.trim()) errors.firstName = 'Enter a first name.'
  if (!values.lastName?.trim()) errors.lastName = 'Enter a last name.'
  if (!values.email?.trim()) errors.email = 'Enter an email address.'
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) errors.email = 'Enter a valid email address.'
  return errors
}
