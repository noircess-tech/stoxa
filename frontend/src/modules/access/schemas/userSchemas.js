import { usernameHint, validUsername } from '../../authentication/validation/usernameSchema.js'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_CHAR_PATTERN = /^\+?[\d ()-]+$/

export const USER_ONBOARDING_METHODS = [
  {
    value: 'EMAIL_INVITATION',
    label: 'Email invitation — Send an activation invitation to set up password and security verification',
  },
  {
    value: 'EXISTING_ACCOUNT',
    label: 'Existing STOXA account — Associate an existing verified account with this organisation',
  },
]

export const emptyUserInvite = {
  firstName: '',
  lastName: '',
  email: '',
  phoneNumber: '',
  username: '',
  onboardingMethod: 'EMAIL_INVITATION',
  departmentIds: [],
  businessUnitIds: [],
  roleIds: [],
  confirmed: false,
}

export function isBusinessUnitEligible(unit, selectedDepartmentIds = []) {
  const deptId = unit?.departmentId || unit?.department?.id || ''
  if (!deptId) return true
  return selectedDepartmentIds.includes(deptId)
}

export function isRoleEligible(role, selectedDepartmentIds = [], selectedBusinessUnitIds = []) {
  const scope = String(role?.scopeType || role?.dataScope || '').toUpperCase()
  if (scope === 'DEPARTMENT') return selectedDepartmentIds.length > 0
  if (scope === 'BUSINESS_UNIT') return selectedBusinessUnitIds.length > 0
  return true
}

export function validatePersonalDetails(values) {
  const errors = {}
  const phoneNumber = values.phoneNumber?.trim() ?? ''
  const phoneDigits = phoneNumber.replace(/\D/g, '').length

  if (!values.firstName?.trim()) errors.firstName = 'Enter a first name.'
  if (!values.lastName?.trim()) errors.lastName = 'Enter a last name.'
  if (!values.email?.trim()) errors.email = 'Enter an email address.'
  else if (!EMAIL_PATTERN.test(values.email.trim())) errors.email = 'Enter a valid email address.'

  if (!phoneNumber) errors.phoneNumber = 'Enter a phone number.'
  else if (!PHONE_CHAR_PATTERN.test(phoneNumber) || phoneDigits < 7 || phoneDigits > 15) {
    errors.phoneNumber = 'Enter a valid phone number.'
  }

  return errors
}

export function validateAccountSetup(values) {
  const errors = {}
  const username = values.username?.trim() ?? ''
  if (username && !validUsername(username)) {
    errors.username = usernameHint
  }
  if (!USER_ONBOARDING_METHODS.some(option => option.value === values.onboardingMethod)) {
    errors.onboardingMethod = 'Select an onboarding method.'
  }
  return errors
}

export function validateOrganisationalAssignment(values, { businessUnits = [] } = {}) {
  const errors = {}
  const selectedDepts = Array.isArray(values.departmentIds) ? values.departmentIds : []
  const selectedUnits = Array.isArray(values.businessUnitIds) ? values.businessUnitIds : []

  const invalidUnit = selectedUnits.find(unitId => {
    const unit = businessUnits.find(candidate => (candidate.id || candidate.businessUnitId) === unitId)
    return unit && !isBusinessUnitEligible(unit, selectedDepts)
  })

  if (invalidUnit) {
    errors.businessUnitIds = 'Selected business units must belong to a selected department or be independent.'
  }
  return errors
}

export function validateRoleAssignment(values, { roles = [] } = {}) {
  const errors = {}
  const selectedRoles = Array.isArray(values.roleIds) ? values.roleIds : []
  const selectedDepts = Array.isArray(values.departmentIds) ? values.departmentIds : []
  const selectedUnits = Array.isArray(values.businessUnitIds) ? values.businessUnitIds : []

  if (roles.length > 0 && selectedRoles.length === 0) {
    errors.roleIds = 'Select at least one organisational role.'
    return errors
  }

  const ineligible = selectedRoles.find(roleId => {
    const role = roles.find(candidate => (candidate.id || candidate.roleId) === roleId)
    return role && !isRoleEligible(role, selectedDepts, selectedUnits)
  })

  if (ineligible) {
    errors.roleIds = 'One or more selected roles require a matching department or business unit assignment.'
  }

  return errors
}

export function validateReviewConfirmation(values) {
  const errors = {}
  if (!values.confirmed) {
    errors.confirmed = 'Confirm the user details and access assignments before creating the user.'
  }
  return errors
}

export function validateUserWizardStep(stepId, values, context = {}) {
  switch (stepId) {
    case 'personal':
      return validatePersonalDetails(values)
    case 'account':
      return validateAccountSetup(values)
    case 'organisation':
      return validateOrganisationalAssignment(values, context)
    case 'roles':
      return validateRoleAssignment(values, context)
    case 'modules':
      return {}
    case 'review':
      return validateReviewConfirmation(values)
    default:
      return {}
  }
}

export function validateUserInvite(values, context = {}) {
  return {
    ...validatePersonalDetails(values),
    ...validateAccountSetup(values),
    ...validateOrganisationalAssignment(values, context),
    ...validateRoleAssignment(values, context),
    ...validateReviewConfirmation(values),
  }
}

export function buildUserInvitePayload(values) {
  const departmentIds = Array.isArray(values.departmentIds) ? values.departmentIds : []
  const businessUnitIds = Array.isArray(values.businessUnitIds) ? values.businessUnitIds : []
  const roleIds = Array.isArray(values.roleIds) ? values.roleIds : []
  const username = values.username?.trim()

  return {
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    email: values.email.trim(),
    phoneNumber: values.phoneNumber.trim(),
    ...(username ? { username } : {}),
    onboardingMethod: values.onboardingMethod,
    departmentIds,
    businessUnitIds,
    roleIds,
    departmentId: departmentIds[0] || '',
    businessUnitId: businessUnitIds[0] || '',
    roleId: roleIds[0] || '',
  }
}
