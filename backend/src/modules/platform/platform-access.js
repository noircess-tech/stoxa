import { timingSafeEqual } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { hashToken } from '../../utils/tokens.js'
import { forbidden, unauthenticated } from '../../utils/AppError.js'
import { csrfTokenFor } from '../../middleware/csrf.js'

export const PLATFORM_COOKIE = 'stoxa_platform_session'
export const PM_CODES = Object.freeze(['PM-01','PM-02','PM-03','PM-04','PM-05','PM-06','PM-07','PM-08','PM-10','PM-11','PM-12','PM-13','PM-14','PM-15','PM-16','PM-18'])
export const PLATFORM_ROLES = Object.freeze(['SUPER_ADMIN','PLATFORM_ADMIN','FINANCE_ADMIN','SUPPORT_ADMIN','ORGANISATION_ADMIN'])
// All scheduled modules remain denied. Visibility is not operation permission.
const ownAccount = new Set(['account:read','account:profile','account:password','account:photo'])
export function canPlatform(role, operation) {
  return PLATFORM_ROLES.includes(role) && (ownAccount.has(operation) || role === 'SUPER_ADMIN' && operation.startsWith('administrators:') &&
    ['read','invite','resend','role','lifecycle'].includes(operation.slice('administrators:'.length)))
}
export function platformPassword(account) {
  // Linked identities MUST NEVER fall back to their customer credential.
  return account.platformRole?.passwordHash ?? (account.platformRole?.customerAccessPreserved ? null : account.passwordHash)
}
export function activeAssignment(assignment) {
  return Boolean(assignment?.activatedAt && !assignment.suspendedAt && !assignment.revokedAt)
}
export function accountView(account, assignment) {
  return { adminId: assignment.adminId, email: account.email, username: account.username,
    firstName: account.firstName ?? '', lastName: account.lastName ?? '', phoneNumber: account.phoneNumber ?? '',
    jobTitle: assignment.jobTitle ?? '', profilePhotoUrl: assignment.profilePhotoUrl, status: 'ACTIVE' }
}
export function platformPayload(session, token) {
  return { admin: { ...accountView(session.account, session.account.platformRole), role: session.account.platformRole.role,
    permissions: ['PM-03'] }, csrfToken: csrfTokenFor(token), sessionExpiresAt: session.expiresAt.toISOString() }
}
export function platformCookieOptions() {
  return { httpOnly: true, secure: env.isProduction, sameSite: 'lax', path: '/' }
}
export async function loadPlatform(request, _response, next) {
  try {
    // Platform web authentication deliberately accepts ONLY its distinct cookie.
    const token = request.cookies?.[PLATFORM_COOKIE]
    if (typeof token !== 'string' || token.length > 256) throw unauthenticated()
    const session = await prisma.session.findUnique({ where: { tokenHash: hashToken(token) }, include: { account: { include: { platformRole: true } } } })
    if (!session || session.portal !== 'PLATFORM' || session.kind !== 'AUTHENTICATED' || session.revokedAt || session.expiresAt <= new Date() ||
      session.account.status !== 'ACTIVE' || !session.account.emailVerifiedAt || !activeAssignment(session.account.platformRole)) throw unauthenticated()
    request.platform = { session, token, assignment: session.account.platformRole }
    next()
  } catch (error) { next(error) }
}
export function platformCsrf(request, _response, next) {
  const received = Buffer.from(request.get('x-csrf-token') ?? '')
  const expected = Buffer.from(csrfTokenFor(request.platform.token))
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return next(forbidden('CSRF_TOKEN_INVALID', 'Refresh your admin session and try again.'))
  next()
}
export function platformPermission(operation) {
  return (request, _response, next) => canPlatform(request.platform.assignment.role, operation)
    ? next() : next(forbidden('PLATFORM_PERMISSION_REQUIRED', 'This administrator action is not permitted.'))
}
export function platformAudit(tx, assignment, action, targetAdminId = assignment.adminId, details = undefined) {
  return tx.auditEvent.create({ data: { portal: 'PLATFORM', actorAccountId: assignment.accountId,
    actorAdminId: assignment.adminId, targetAdminId, details, action } })
}
