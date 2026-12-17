/**
 * The shape returned both by sign-in and by the session lookup.
 *
 * Kept in one place because the client rehydrates its whole auth state from
 * either endpoint, and a field that exists on one but not the other shows up as
 * a random logout on refresh. Pure and import-free so it can be tested without
 * a database.
 */
export function presentAccount(account) {
  return {
    publicId: account.publicId ?? null,
    email: account.email,
    username: account.username ?? null,
    firstName: account.firstName ?? '',
    lastName: account.lastName ?? '',
    phoneNumber: account.phoneNumber ?? '',
    jobTitle: account.jobTitle ?? '',
    profilePhotoUrl: typeof account.profilePhotoUrl === 'string' && /^\/api\/auth\/organisation\/profile-photo(?:\?v=[a-f0-9-]+)?$/.test(account.profilePhotoUrl) ? account.profilePhotoUrl : null,
  }
}

export function presentMembership(membership) {
  return {
    organisationId: membership?.organisation.id ?? null,
    publicId: membership?.publicId ?? null,
    organisationPublicId: membership?.organisation.publicId ?? null,
    tenantId: membership?.organisation.tenantId ?? null,
    organisationName: membership?.organisation.name ?? null,
    role: membership?.role ?? null,
    onboarding: membership?.organisation.onboarding
      ? { nextStep: membership.organisation.onboarding.nextStep }
      : null,
  }
}

export function presentAdminPreviewSession({ account, assignment, permissions, organisation, entitlements }) {
  return {
    authenticated: true,
    accessMode: 'ADMIN_PREVIEW',
    onboardingRequired: false,
    organisationRequired: false,
    subscriptionRequired: false,
    redirectTo: '/workspace',
    account: presentAccount(account),
    administrator: {
      adminId: assignment.adminId,
      role: assignment.role,
      permissions,
    },
    organisation,
    entitlements,
    organisationId: organisation.id,
    organisationPublicId: organisation.publicId ?? null,
    tenantId: organisation.tenantId ?? null,
    organisationName: organisation.name,
    publicId: null,
    role: null,
    onboarding: null,
    accountStatus: account.status,
    emailVerified: account.emailVerifiedAt !== null,
    sessionKind: 'AUTHENTICATED',
  }
}
