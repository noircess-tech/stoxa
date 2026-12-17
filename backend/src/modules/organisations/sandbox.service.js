import { prisma } from '../../config/database.js'
import { hasWorkspaceBypassPermission, workspacePermissionsFor } from '../platform/platform-access.js'

export const SANDBOX_SYSTEM_KEY = 'STOXA_INTERNAL_SANDBOX'
export const SANDBOX_NAME = 'STOXA Sandbox'
export const SANDBOX_TYPE = 'INTERNAL'
export const SANDBOX_ENVIRONMENT = 'SANDBOX'

export const SANDBOX_MODULE_CODES = Object.freeze([
  'PROCUREMENT',
  'INVENTORY',
  'FINANCE',
  'SRM',
  'PRODUCT',
  'WAREHOUSE',
  'SALES',
  'CRM',
  'POINT_OF_SALE',
  'LOGISTICS',
  'HUMAN_RESOURCES',
  'PROJECT',
])

export const SANDBOX_APPLICATION_IDS = Object.freeze([
  'account',
  'organisation',
  'access',
  'security',
  'settings',
  'procurement',
  'inventory',
  'finance',
  'srm',
  'product',
  'warehouse',
  'sales',
  'crm',
  'point-of-sale',
  'logistics',
  'human-resources',
  'project',
  'flow',
  'insight',
  'spaces',
])

const SANDBOX_SELECT = {
  id: true,
  publicId: true,
  tenantId: true,
  name: true,
  type: true,
  environment: true,
  isInternal: true,
  systemKey: true,
  billingExempt: true,
  subscriptionExempt: true,
  industry: true,
  countryCode: true,
  businessEmail: true,
  businessPhone: true,
  defaultCurrency: true,
}

export function isInternalSandbox(organisation) {
  return Boolean(
    organisation &&
    organisation.isInternal === true &&
    organisation.environment === SANDBOX_ENVIRONMENT &&
    organisation.systemKey === SANDBOX_SYSTEM_KEY,
  )
}

/**
 * Idempotently provisions the single internal STOXA Sandbox organisation.
 *
 * Uses a unique `systemKey` plus a PostgreSQL transaction advisory lock so
 * concurrent administrator sign-ins can never create duplicate sandbox rows.
 * Never fabricates onboarding progress, subscription rows, or payment records.
 */
export async function ensureSandboxOrganisation() {
  const existing = await prisma.organisation.findUnique({
    where: { systemKey: SANDBOX_SYSTEM_KEY },
    select: SANDBOX_SELECT,
  })
  if (existing) return existing

  return prisma.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('stoxa-internal-sandbox', 0))::text`
    const lockedExisting = await tx.organisation.findUnique({
      where: { systemKey: SANDBOX_SYSTEM_KEY },
      select: SANDBOX_SELECT,
    })
    if (lockedExisting) return lockedExisting

    return tx.organisation.create({
      data: {
        name: SANDBOX_NAME,
        type: SANDBOX_TYPE,
        environment: SANDBOX_ENVIRONMENT,
        isInternal: true,
        systemKey: SANDBOX_SYSTEM_KEY,
        billingExempt: true,
        subscriptionExempt: true,
        defaultCurrency: 'KES',
      },
      select: SANDBOX_SELECT,
    })
  })
}

export function sandboxEntitlementsFor(assignment) {
  if (!hasWorkspaceBypassPermission(assignment)) {
    return { moduleCodes: [], applicationIds: [], billingExempt: false, subscriptionExempt: false }
  }
  return {
    moduleCodes: [...SANDBOX_MODULE_CODES],
    applicationIds: [...SANDBOX_APPLICATION_IDS],
    billingExempt: true,
    subscriptionExempt: true,
  }
}

export function presentSandboxOrganisation(organisation) {
  return {
    id: organisation.id,
    publicId: organisation.publicId,
    tenantId: organisation.tenantId,
    name: organisation.name,
    type: organisation.type ?? SANDBOX_TYPE,
    environment: organisation.environment ?? SANDBOX_ENVIRONMENT,
    isInternal: true,
    billingExempt: Boolean(organisation.billingExempt),
    subscriptionExempt: Boolean(organisation.subscriptionExempt),
    industry: organisation.industry ?? null,
    countryCode: organisation.countryCode ?? null,
    businessEmail: organisation.businessEmail ?? null,
    businessPhone: organisation.businessPhone ?? null,
  }
}

const ADMIN_ROLE_DISPLAY = {
  SUPER_ADMIN: 'Super Admin',
  PLATFORM_ADMIN: 'Platform Admin',
  SUPPORT_ADMIN: 'Support Admin',
  FINANCE_ADMIN: 'Finance Admin',
  ORGANISATION_ADMIN: 'Organisation Admin',
}

export function buildSandboxWorkspace(organisation, assignment) {
  const entitlements = sandboxEntitlementsFor(assignment)
  const permissions = workspacePermissionsFor(assignment)
  return {
    accessMode: 'ADMIN_PREVIEW',
    organisation: presentSandboxOrganisation(organisation),
    administrator: {
      adminId: assignment.adminId,
      role: assignment.role,
      permissions,
    },
    entitlements,
    access: {
      mode: 'ADMIN_PREVIEW',
      revision: 'sandbox',
      roleName: ADMIN_ROLE_DISPLAY[assignment.role] ?? 'Administrator',
      applicationIds: entitlements.applicationIds,
      moduleCodes: entitlements.moduleCodes,
      permissions,
      resources: {
        work: true,
        spaces: true,
      },
    },
    subscription: {
      planName: 'Internal Sandbox',
      arrangement: 'INTERNAL_SANDBOX',
      status: 'EXEMPT',
      billingCycle: null,
      accessGranted: true,
      billingExempt: true,
      subscriptionExempt: true,
      paymentExempt: true,
      billingManagement: false,
      includedUsers: null,
      moduleCodes: entitlements.moduleCodes,
      capacity: null,
      actions: [],
      notices: [],
      billingHistory: [],
    },
    onboarding: {
      required: false,
      bypassed: true,
      nextStep: null,
    },
  }
}
