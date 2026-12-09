import { AppError, forbidden, notFound } from '../utils/AppError.js'
import { prisma } from '../config/database.js'
import { recordAuditEvent } from '../services/auditService.js'
import { isInternalSandbox } from '../modules/organisations/sandbox.service.js'

/**
 * Resolves the caller's membership for the organisation in the URL, and refuses
 * the request when it does not exist.
 *
 * The rule this enforces: an organisation identifier in a path is never trusted
 * on its own. The membership lookup is the authorisation check, so a caller
 * cannot distinguish "not yours" from "does not exist" — both are 403/404 with
 * no data returned.
 */
export function requireOrganisation(paramName = 'organisationId') {
  return async (request, _response, next) => {
    try {
      const organisationId = request.params[paramName]
      if (typeof organisationId !== 'string' || organisationId.trim() === '') {
        throw notFound('ORGANISATION_NOT_FOUND', 'We could not find that organisation.')
      }

      if (!request.account) {
        throw new AppError('UNAUTHENTICATED', 'Sign in to continue.', 401)
      }

      if (request.session?.accessMode === 'ADMIN_PREVIEW') {
        if (!request.adminPreview || organisationId !== request.session.organisationId) {
          await recordAuditEvent({
            portal: 'ORGANISATION',
            action: 'ADMIN_CROSS_TENANT_ACCESS_DENIED',
            actorAccountId: request.account.id,
            actorAdminId: request.adminPreview?.assignment?.adminId ?? null,
            organisationId,
            details: { reason: 'TENANT_ISOLATION' },
          }).catch(() => {})
          throw forbidden('ORGANISATION_ACCESS_DENIED', 'You do not have access to this organisation.')
        }

        const organisation = await prisma.organisation.findUnique({
          where: { id: organisationId },
          select: {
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
          },
        })

        if (!isInternalSandbox(organisation)) {
          throw forbidden('ORGANISATION_ACCESS_DENIED', 'You do not have access to this organisation.')
        }

        request.organisation = organisation
        request.membership = null
        return next()
      }

      const membership = await prisma.organisationMembership.findUnique({
        where: { organisationId_accountId: { organisationId, accountId: request.account.id } },
        select: {
          id: true,
          role: true,
          status: true,
          organisation: { select: { id: true, name: true, isInternal: true } },
        },
      })

      if (!membership || membership.organisation?.isInternal) {
        // Same response whether the organisation is absent, internal sandbox, or simply not theirs.
        throw forbidden('ORGANISATION_ACCESS_DENIED', 'You do not have access to this organisation.')
      }

      if (membership.status !== 'ACTIVE') {
        throw forbidden('MEMBERSHIP_INACTIVE', 'Your access to this organisation is not active.')
      }

      request.organisation = membership.organisation
      request.membership = membership
      return next()
    } catch (error) {
      return next(error)
    }
  }
}

export function rejectSandboxBilling(request, _response, next) {
  if (request.session?.accessMode === 'ADMIN_PREVIEW' || request.organisation?.billingExempt) {
    return next(forbidden('SANDBOX_BILLING_EXEMPT', 'Billing and checkout operations are disabled for the internal sandbox.'))
  }
  return next()
}

/**
 * Role gate. OWNER and ADMIN are separated deliberately: an ADMIN should not be
 * able to remove the last OWNER or delete the organisation.
 */
const roleRank = { VIEWER: 1, STAFF: 2, MANAGER: 3, ADMIN: 4, OWNER: 5 }

export function requireRole(minimum) {
  return (request, _response, next) => {
    const role = request.membership?.role
    if (!role || roleRank[role] < roleRank[minimum]) {
      return next(forbidden('INSUFFICIENT_ROLE', 'You do not have permission to do that.'))
    }
    return next()
  }
}
