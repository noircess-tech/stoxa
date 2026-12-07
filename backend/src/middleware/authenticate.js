import { prisma } from '../config/database.js'
import { hashToken } from '../utils/tokens.js'
import { readSessionToken } from '../modules/authentication/session.cookie.js'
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
    where: { tokenHash: hashToken(token), account: { OR: [{ platformRole: { is: null } }, { platformRole: { is: { customerAccessPreserved: true } } }] } },
    select: {
      id: true,
      kind: true,
      portal: true,
      expiresAt: true,
      revokedAt: true,
      invitationId: true,
      account: { select: { id: true, email: true, status: true, emailVerifiedAt: true } },
    },
  })

  if (!session || session.portal !== 'ORGANISATION') return null
  if (session.revokedAt !== null) return null
  if (session.expiresAt.getTime() <= Date.now()) return null
  if (session.account.status !== 'ACTIVE') return null

  return { ...session, token }
}

export function authenticate(request, _response, next) {
  loadSession(request).then(
    (session) => {
      if (!session) return next(unauthenticated('UNAUTHENTICATED', 'Sign in to continue.'))
      request.session = session
      request.account = session.account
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
