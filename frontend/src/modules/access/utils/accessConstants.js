export const accessSections = [
  { id: 'overview', label: 'Overview', path: '', description: 'Manage people, roles, permissions, and organisational structure.' },
  { id: 'users', label: 'Users', path: 'users', description: 'Invite users and manage organisation access.' },
  { id: 'roles', label: 'Roles', path: 'roles', description: 'Define reusable access roles and scope.' },
  { id: 'permissions', label: 'Permissions', path: 'permissions', description: 'Review and assign permission sets.' },
  { id: 'departments', label: 'Departments', path: 'departments', description: 'Organise teams and reporting structure.' },
  { id: 'business-units', label: 'Business Units', path: 'business-units', description: 'Manage branches or operating units.' },
  { id: 'modules', label: 'Modules', path: 'modules', description: 'Control module availability and assignments.' },
  { id: 'audit-logs', label: 'Audit Logs', path: 'audit-logs', description: 'Review access and security events.' },
  { id: 'security', label: 'Security', path: 'security', description: 'Sessions, MFA, and sign-in protection.' },
]

export const accessApplications = [
  { id: 'users', label: 'Users', icon: 'Users', path: 'users', description: 'Invite users and manage organisation access.' },
  { id: 'departments', label: 'Departments', icon: 'Building2', path: 'departments', description: 'Organise teams and reporting structure.' },
  { id: 'business-units', label: 'Business Units', icon: 'Store', path: 'business-units', description: 'Manage branches or operating units.' },
  { id: 'modules', label: 'Modules', icon: 'Boxes', path: 'modules', description: 'Control module availability and assignments.' },
  { id: 'roles', label: 'Roles', icon: 'ShieldCheck', path: 'roles', description: 'Define reusable access roles and scope.' },
  { id: 'permissions', label: 'Permissions', icon: 'KeyRound', path: 'permissions', description: 'Review and assign permission sets.' },
  { id: 'audit-logs', label: 'Audit Logs', icon: 'ShieldAlert', path: 'audit-logs', description: 'Review access and security events.' },
]

// Contextual sub-navigation for each application.
// When a user is inside an application, these sub-items appear in the sidebar.
export const accessSubNavigation = {
  users: [
    { id: 'all-users', label: 'All users', path: 'users' },
    { id: 'add-user', label: 'Add user', path: 'users/add' },
  ],
  departments: [
    { id: 'all-departments', label: 'All departments', path: 'departments' },
    { id: 'create-department', label: 'Create department', path: 'departments/create' },
  ],
  'business-units': [
    { id: 'all-business-units', label: 'All business units', path: 'business-units' },
    { id: 'create-business-unit', label: 'Create business unit', path: 'business-units/create' },
  ],
  modules: [
    { id: 'all-modules', label: 'All modules', path: 'modules' },
    { id: 'assign-module', label: 'Assign module', path: 'modules/assign' },
  ],
  roles: [
    { id: 'all-roles', label: 'All roles', path: 'roles' },
    { id: 'create-role', label: 'Create role', path: 'roles/create' },
  ],
  permissions: [
    { id: 'all-permissions', label: 'All permissions', path: 'permissions' },
    { id: 'assign-permissions', label: 'Assign permissions', path: 'permissions/assign' },
  ],
  'audit-logs': [
    { id: 'all-audit-logs', label: 'All audit logs', path: 'audit-logs' },
  ],
  security: [
    { id: 'sessions', label: 'Sessions', path: 'security/sessions' },
    { id: 'mfa', label: 'Multi-factor authentication', path: 'security/mfa' },
    { id: 'mfa-policy', label: 'MFA policy', path: 'security/mfa/policy' },
  ],
}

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

export function getSubNavigation(appId) {
  return accessSubNavigation[appId] || []
}

export function getActiveSubNav(appId, currentPath) {
  const subs = getSubNavigation(appId)
  if (!subs.length) return null
  return subs.find(sub => currentPath.endsWith(sub.path)) || subs[0]
}
