export const emptyBusinessUnit = { name: '', description: '', type: 'BRANCH', parentBusinessUnitId: '', departmentId: '', managerUserId: '' }
export function validateBusinessUnit(values) {
  const errors = {}
  if (!values.name?.trim()) errors.name = 'Enter a business unit name.'
  return errors
}
