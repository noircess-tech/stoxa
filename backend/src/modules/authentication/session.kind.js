/**
 * Which kind of session a given user should receive.
 *
 * A plain function with no imports, so the rule can be tested without a
 * database and without dragging in the Prisma client. That matters because
 * getting this backwards fails silently at runtime: it only shows up as a user
 * who cannot get past the button they were just shown.
 *
 * No membership  -> SETUP. They still have to register an organisation, and
 *                   organisation registration only accepts SETUP
 *                   (see organisation.service.js -> assertCanRegister).
 * Has membership -> AUTHENTICATED. They are a full user of an organisation, and
 *                   the stronger kind is also what stops a normal login being
 *                   used to create additional tenants.
 */
export function sessionKindFor(membership) {
  return membership ? 'AUTHENTICATED' : 'SETUP'
}
