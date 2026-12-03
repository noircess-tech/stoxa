// Backend only. Call inside the SAME transaction that inserts the owning record.
// No standalone HTTP allocator: unused/replayed requests must not consume IDs.
// Department/team/employee CRUD is not implemented yet; these prefixes are ready
// for those modules without inventing domain tables or bypassing entitlements.
const sequentialPrefixes = new Map([
  ['BRANCH', 'BRN'], ['DEPARTMENT', 'DPT'], ['TEAM', 'TEM'],
  ['REGISTER', 'REG'], ['EMPLOYEE', 'EMP'],
])
export async function allocateScopedIdentifier(tx, organisationId, kind) {
  const prefix = sequentialPrefixes.get(kind)
  if (!prefix || typeof organisationId !== 'string' || !organisationId) throw new TypeError('An organisation and approved identifier kind are required.')
  const [row] = await tx.$queryRaw`SELECT stoxa_next_identifier(${organisationId}, ${prefix}) AS value`
  return row.value
}
