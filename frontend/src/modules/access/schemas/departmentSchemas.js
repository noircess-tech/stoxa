export const emptyDepartment = { name: '', description: '', parentDepartmentId: '', managerUserId: '' }
export function validateDepartment(values) {
  const errors = {}
  if (!values.name?.trim()) errors.name = 'Enter a department name.'
  return errors
}
