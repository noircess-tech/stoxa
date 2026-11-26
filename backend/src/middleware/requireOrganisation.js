import { AppError, forbidden, notFound } from '../utils/AppError.js'
import { prisma } from '../config/database.js'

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

      const membership = await prisma.organisationMembership.findUnique({
        where: { organisationId_accountId: { organisationId, accountId: request.account.id } },
        select: {
          id: true,
          role: true,
          status: true,
          organisation: { select: { id: true, name: true } },
        },
      })

      if (!membership) {
        // Same response whether the organisation is absent or simply not theirs.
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
