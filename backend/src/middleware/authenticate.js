import { prisma } from '../config/database.js'
import { hashToken } from '../utils/tokens.js'
import { readSessionToken } from '../modules/authentication/session.cookie.js'
import { activeAssignment, hasWorkspaceBypassPermission, workspacePermissionsFor } from '../modules/platform/platform-access.js'
import { isInternalSandbox } from '../modules/organisations/sandbox.service.js'
import { forbidden, unauthenticated } from '../utils/AppError.js'

/**
 * Resolves the calling session to an account.
 *
 * Accepts either the HttpOnly cookie (web) or `Authorization: Bearer` (mobile).
 * Both resolve to the same Session row, so authorisation downstream is
 * identical for both clients.
 *
 * A session is only usable when it is not revoked, not expired, and its account
 * is active. `kind` is exposed so a SETUP session cannot silently act as a full
 * login once that distinction starts to matter.
 */
export async function loadSession(request) {
  const token = readSessionToken(request)
  if (!token) return null

  const session = await prisma.session.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      id: true,
      kind: true,
      portal: true,
      accessMode: true,
      organisationId: true,
      expiresAt: true,
      revokedAt: true,
      invitationId: true,
      account: {
        select: {
          id: true,
          email: true,
          status: true,
          emailVerifiedAt: true,
          platformRole: {
            select: {
              adminId: true,
              role: true,
              activatedAt: true,
              suspendedAt: true,
              revokedAt: true,
              customerAccessPreserved: true,
              grantedPermissions: true,
              revokedPermissions: true,
            },
          },
        },
      },
      organisation: {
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
      },
    },
  })

  if (!session || session.portal !== 'ORGANISATION') return null
  if (session.revokedAt !== null) return null
  if (session.expiresAt.getTime() <= Date.now()) return null
  if (session.account.status !== 'ACTIVE') return null

  if (session.accessMode === 'ADMIN_PREVIEW') {
    const assignment = session.account.platformRole
    if (
      session.kind !== 'AUTHENTICATED' ||
      session.account.emailVerifiedAt === null ||
      !activeAssignment(assignment) ||
      !hasWorkspaceBypassPermission(assignment) ||
      !isInternalSandbox(session.organisation)
    ) {
      return null
    }
    return {
      ...session,
      token,
      adminPreview: {
        assignment,
        permissions: workspacePermissionsFor(assignment),
        organisation: session.organisation,
      },
    }
  }

  if (session.account.platformRole && !session.account.platformRole.customerAccessPreserved) {
    return null
  }

  return { ...session, token }
}

export function authenticate(request, _response, next) {
  loadSession(request).then(
    (session) => {
      if (!session) return next(unauthenticated('UNAUTHENTICATED', 'Sign in to continue.'))
      request.session = session
      request.account = session.account
      if (session.adminPreview) request.adminPreview = session.adminPreview
      return next()
    },
    (error) => next(error),
  )
}

/**
 * Loads the session only if present, without rejecting. Useful for routes whose
 * response differs for signed-in callers but which are public overall.
 */
export function optionalAuthenticate(request, _response, next) {
  loadSession(request).then(
    (session) => {
      if (session) {
        request.session = session
        request.account = session.account
      }
      return next()
    },
    (error) => next(error),
  )
}

export function requireSessionKind(kind) {
  return (request, _response, next) => {
    if (!request.session) return next(unauthenticated('UNAUTHENTICATED', 'Sign in to continue.'))
    if (request.session.kind !== kind) {
      return next(forbidden('SESSION_SCOPE_INVALID', 'Your setup session has expired. Sign in again to continue.'))
    }
    return next()
  }
}
