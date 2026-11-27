import { prisma } from '../../config/database.js'

/**
 * Creates the organisation, the OWNER membership and the onboarding record in a
 * single transaction.
 *
 * All three are required for a usable tenant: an organisation without a
 * membership can never be administered, and one without onboarding progress
 * cannot resume the setup flow. A partial write here would be unrecoverable
 * without manual SQL, so this deliberately never splits.
 */
export async function createOrganisationWithOwner(accountId, details, audit) {
  return prisma.$transaction(async (tx) => {
    const organisation = await tx.organisation.create({
      data: {
        name: details.name,
        type: details.type,
        industry: details.industry,
        countryCode: details.countryCode,
        businessEmail: details.businessEmail,
        businessPhone: details.businessPhone,
        businessAddress: details.businessAddress,
        registrationNumber: details.registrationNumber,
        taxIdentificationNumber: details.taxIdentificationNumber,
        defaultCurrency: 'KES',
      },
      select: { id: true },
    })

    const membership = await tx.organisationMembership.create({
      data: {
        organisationId: organisation.id,
        accountId,
        role: 'OWNER',
        status: 'ACTIVE',
      },
      select: { id: true, role: true, status: true },
    })

    const onboarding = await tx.onboardingProgress.create({
      data: { organisationId: organisation.id, nextStep: 'CHOOSE_PLAN' },
      select: { nextStep: true, completedAt: true },
    })

    await tx.auditEvent.create({
      data: {
        actorAccountId: audit.actorAccountId,
        organisationId: organisation.id,
        portal: 'ORGANISATION',
        action: audit.action,
      },
    })

    return { organisation: organisation, membership, onboarding }
  })
}

export function findMembership(organisationId, accountId) {
  return prisma.organisationMembership.findUnique({
    where: { organisationId_accountId: { organisationId, accountId } },
    select: { id: true, role: true, status: true },
  })
}

export function findOnboarding(organisationId) {
  return prisma.onboardingProgress.findUnique({
    where: { organisationId },
    select: { nextStep: true, completedAt: true, updatedAt: true },
  })
}

export function findOrganisationByNameAndOwner(name, accountId) {
  return prisma.organisation.findFirst({
    where: { name, memberships: { some: { accountId, role: 'OWNER' } } },
    select: { id: true },
  })
}
