export function groupPermissions(permissions = []) {
  return permissions.reduce((groups, permission) => {
    const key = permission.category || permission.module || 'General'
    groups[key] = groups[key] || []
    groups[key].push(permission)
    return groups
  }, {})
}
