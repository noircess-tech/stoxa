export const adminRoles = Object.freeze({
  SUPER_ADMIN: 'SUPER_ADMIN',
  PLATFORM_ADMIN: 'PLATFORM_ADMIN',
  FINANCE_ADMIN: 'FINANCE_ADMIN',
  SUPPORT_ADMIN: 'SUPPORT_ADMIN',
  ORGANISATION_ADMIN: 'ORGANISATION_ADMIN',
})

export const adminRoleLabels = Object.freeze({
  [adminRoles.SUPER_ADMIN]: 'Super Admin',
  [adminRoles.PLATFORM_ADMIN]: 'Platform Admin',
  [adminRoles.FINANCE_ADMIN]: 'Finance Admin',
  [adminRoles.SUPPORT_ADMIN]: 'Support Admin',
  [adminRoles.ORGANISATION_ADMIN]: 'Organisation Admin',
})

export const assignableAdminRoles = Object.freeze(Object.values(adminRoles))

export function isAdminRole(role) {
  return Object.hasOwn(adminRoleLabels, role)
}

export function canManageAdministrators(role) {
  return role === adminRoles.SUPER_ADMIN
}
