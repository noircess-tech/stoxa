export const emptyModuleAssignment = { moduleCode: '', targetType: 'USER', targetId: '', businessUnitId: '' }
export function validateModuleAssignment(values) {
  const errors = {}
  if (!values.moduleCode) errors.moduleCode = 'Select a module.'
  if (!values.targetType) errors.targetType = 'Select an assignment target.'
  if (!values.targetId) errors.targetId = 'Select a target.'
  return errors
}
