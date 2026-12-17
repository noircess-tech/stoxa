export const emptyRole = { name: '', description: '', scopeType: 'ORGANISATION', permissions: [], status: 'ACTIVE', dataScope: 'ALL_RECORDS', restrictions: '' }
export function validateRole(values) {
  const errors = {}
  if (!values.name?.trim()) errors.name = 'Enter a role name.'
  return errors
}
