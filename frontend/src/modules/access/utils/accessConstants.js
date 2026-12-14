export const accessSections = [
  { id: 'overview', label: 'Overview', path: '', description: 'Manage people, roles, permissions, and organisational structure.' },
  { id: 'users', label: 'Users', path: 'users', description: 'Invite users and manage organisation access.' },
  { id: 'roles', label: 'Roles', path: 'roles', description: 'Define reusable access roles and scope.' },
  { id: 'permissions', label: 'Permissions', path: 'permissions', description: 'Review and assign permission sets.' },
  { id: 'departments', label: 'Departments', path: 'departments', description: 'Organise teams and reporting structure.' },
  { id: 'business-units', label: 'Business Units', path: 'business-units', description: 'Manage branches or operating units.' },
  { id: 'modules', label: 'Modules', path: 'modules', description: 'Control module availability and assignments.' },
]

export const accessStatuses = {
  ACTIVE: 'Active',
  INACTIVE: 'Inactive',
  INVITED: 'Invited',
  SUSPENDED: 'Suspended',
  PENDING: 'Pending',
}

export const scopeTypes = ['ORGANISATION', 'BUSINESS_UNIT', 'DEPARTMENT', 'SELF']

export function statusLabel(status) {
  return accessStatuses[status] || status || 'Unknown'
}
