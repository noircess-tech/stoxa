export function isModuleAssignable(module) {
  if (!module) return false
  if (module.available === false) return false
  if (module.enabled === false) return false
  return true
}

export function moduleStatusLabel(module) {
  if (!module) return 'Unavailable'
  if (module.assigned) return 'Assigned'
  if (isModuleAssignable(module)) return 'Available'
  return 'Unavailable'
}
