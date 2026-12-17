import { codeTemplate } from '../../integrations/email/resend.client.js'
import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { AppError, badRequest, conflict, forbidden, notFound } from '../../utils/AppError.js'
import { generateOpaqueToken, hashToken, generateCode, codeVerifier, verifierMatches } from '../../utils/tokens.js'
import { hashPassword, verifyPassword } from '../../utils/password.js'
import { isEmail, isPasswordAcceptable } from '../authentication/auth.validation.js'
import { PLATFORM_ROLES, activeAssignment, hasWorkspaceBypassPermission, platformAudit, workspacePermissionsFor } from './platform-access.js'

export const expiry = minutes => new Date(Date.now() + minutes * 60000)
export async function locked(work) {
  return prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('platform-admin-lifecycle', 0))::text`
    return work(tx)
  }, { timeout: 20000 })
}
export async function requireCurrent(tx, actor, superOnly = false) {
  const assignment = await tx.platformRoleAssignment.findUnique({ where: { accountId: actor.accountId }, include: { account: true } })
  if (!activeAssignment(assignment) || assignment.account.status !== 'ACTIVE' || !assignment.account.emailVerifiedAt || superOnly && assignment.role !== 'SUPER_ADMIN') throw forbidden()
  return assignment
}
export function adminStatus(a) {
  return a.revokedAt ? 'DEACTIVATED' : a.suspendedAt ? 'SUSPENDED' : a.activatedAt ? 'ACTIVE' : a.setupStartedAt ? 'PENDING_SETUP' : 'INVITED'
}
export function directoryView(a) {
  return { adminId: a.adminId, email: a.account.email, username: a.account.username,
    firstName: a.account.firstName ?? '', lastName: a.account.lastName ?? '', phoneNumber: a.account.phoneNumber ?? '',
    jobTitle: a.jobTitle ?? '', role: a.role, status: adminStatus(a),
    permissions: workspacePermissionsFor(a),
    workspaceBypassEnabled: hasWorkspaceBypassPermission(a),
    createdAt: a.createdAt.toISOString() }
}
export function assertMailConfigured() {
  if (!env.resendApiKey || !env.resendFrom) throw new AppError('EMAIL_UNAVAILABLE', 'Administrator email delivery must be configured first.', 503)
  const origin = new URL(env.frontendBaseUrl)
  if (env.isProduction && origin.protocol !== 'https:') throw new AppError('EMAIL_UNAVAILABLE', 'Secure frontend URL is required.', 503)
}
async function sendMail(email, code, token, invitation, key) {
  assertMailConfigured()
  const link = new URL('/admin/activate', env.frontendBaseUrl)
  link.searchParams.set('token', token)
  const template = invitation ? undefined : codeTemplate(env.resendPasswordResetTemplateId, 'RESET_CODE', code, 10)
  const response = await fetch('https://api.resend.com/emails', { method: 'POST', signal: AbortSignal.timeout(10000),
    headers: { Authorization: `Bearer ${env.resendApiKey}`, 'Content-Type': 'application/json', 'Idempotency-Key': key },
    body: JSON.stringify({ from: env.resendFrom, to: [email], subject: invitation ? 'STOXA administrator invitation' : 'STOXA administrator password reset',
      ...(template ? { template } : { text: `${invitation ? `Activate your invited administrator account: ${link.href}\n` : ''}Your one-use code is ${code}. It expires in 10 minutes. If you did not request this, ignore it.` }) }) })
  if (!response.ok) throw new AppError('EMAIL_DELIVERY_FAILED', 'Could not send administrator email. Try again shortly.', 503)
}
async function issue(tx, account, purpose, role, token = generateOpaqueToken()) {
  const code = generateCode()
  await tx.platformChallenge.updateMany({ where: { accountId: account?.id ?? undefined, email: account.email, purpose, consumedAt: null }, data: { consumedAt: new Date() } })
  const challenge = await tx.platformChallenge.create({ data: { accountId: account.id, email: account.email, purpose, role,
    tokenHash: hashToken(token), codeHash: 'pending', expiresAt: expiry(10) } })
  await tx.platformChallenge.update({ where: { id: challenge.id }, data: { codeHash: codeVerifier(code, challenge.id) } })
  await sendMail(account.email, code, token, purpose === 'INVITATION', challenge.id)
  return { challenge, token }
}
export async function inviteAdministrator(actor, email, role, bootstrap = false) {
  assertMailConfigured()
  email = typeof email === 'string' ? email.trim().toLowerCase() : ''
  if (!isEmail(email) || email.length > 254 || !PLATFORM_ROLES.includes(role)) throw badRequest('INVALID_INVITATION', 'Provide a valid email and administrator role.')
  return locked(async tx => {
    if (bootstrap) {
      if (await tx.platformRoleAssignment.count()) throw conflict('BOOTSTRAP_CLOSED', 'Initial administrator provisioning has already occurred.')
      if (role !== 'SUPER_ADMIN') throw forbidden()
    } else await requireCurrent(tx, actor, true)
    let account = await tx.account.findUnique({ where: { email }, include: { platformRole: true } })
    const linked = Boolean(account)
    // Invitation grants NO authority yet and never changes the customer record.
    if (account && (account.platformRole || account.status !== 'ACTIVE' || !account.emailVerifiedAt || !account.passwordHash)) {
      throw conflict('ACCOUNT_NOT_ELIGIBLE', 'This account cannot accept a linked administrator invitation. Contact the operator; do not delete the account.')
    }
    if (!account) account = await tx.account.create({ data: { email, status: 'EMAIL_VERIFICATION_PENDING' } })
    const assignment = await tx.platformRoleAssignment.create({ data: { accountId: account.id, role, customerAccessPreserved: linked } })
    await issue(tx, account, 'INVITATION', role)
    await platformAudit(tx, bootstrap ? assignment : actor, bootstrap ? 'PLATFORM_BOOTSTRAP_INVITED' : 'PLATFORM_ADMIN_INVITED', assignment.adminId)
    return directoryView({ ...assignment, account })
  })
}
const gone = () => new AppError('CHALLENGE_EXPIRED', 'This link or code is invalid or expired.', 410)
export async function invitationFor(tx, token) {
  if (typeof token !== 'string' || token.length < 32 || token.length > 256) throw gone()
  const c = await tx.platformChallenge.findUnique({ where: { tokenHash: hashToken(token) }, include: { account: { include: { platformRole: true } } } })
  if (!c || c.purpose !== 'INVITATION' || c.consumedAt || c.expiresAt <= new Date() || c.attempts >= 5 || !c.account ||
    !invitationAccountEligible(c.account) || c.account.platformRole?.role !== c.role || c.account.email !== c.email || c.account.platformRole.activatedAt || c.account.platformRole.revokedAt || c.account.platformRole.suspendedAt) throw gone()
  return c
}
function invitationAccountEligible(account) {
  return account.platformRole?.customerAccessPreserved
    ? account.status === 'ACTIVE' && Boolean(account.emailVerifiedAt && account.passwordHash)
    : account.status === 'EMAIL_VERIFICATION_PENDING'
}
export function invitationView(c) {
  return { existingAccount: Boolean(c.account.platformRole.customerAccessPreserved), adminId: c.account.platformRole.adminId, email: c.email, role: c.role, expiresAt: c.expiresAt.toISOString() }
}
export async function verifyChallenge(token, code, purpose) {
  const result = await locked(async tx => {
    const c = purpose === 'INVITATION' ? await invitationFor(tx, token) : await tx.platformChallenge.findUnique({ where: { id: typeof token === 'string' ? token : '' }, include: { account: { include: { platformRole: true } } } })
    if (!c || c.purpose !== purpose || c.consumedAt || c.verifiedAt || c.expiresAt <= new Date() || c.attempts >= 5 || !c.account ||
      purpose === 'RECOVERY' && (c.account.status !== 'ACTIVE' || !activeAssignment(c.account.platformRole) || c.role !== c.account.platformRole.role || c.email !== c.account.email)) throw gone()
    if (typeof code !== 'string' || !/^\d{6}$/.test(code) || !verifierMatches(code, c.id, c.codeHash)) {
      await tx.platformChallenge.update({ where: { id: c.id }, data: { attempts: { increment: 1 } } })
      return null // Commit attempt counter before rejecting.
    }
    if (purpose === 'INVITATION') await tx.platformRoleAssignment.update({ where: { accountId: c.accountId }, data: { setupStartedAt: new Date() } })
    await platformAudit(tx, c.account.platformRole, purpose === 'INVITATION' ? 'PLATFORM_INVITATION_VERIFIED' : 'PLATFORM_RECOVERY_CODE_VERIFIED')
    const grant = generateOpaqueToken(), end = expiry(10)
    await tx.platformChallenge.update({ where: { id: c.id }, data: { verifiedAt: new Date(), grantHash: hashToken(grant), grantExpiresAt: end } })
    return { ...(purpose === 'INVITATION' ? { invitation: invitationView(c), setupToken: grant } : { resetToken: grant }), expiresAt: end.toISOString() }
  })
  if (!result) throw badRequest('INVALID_CODE', 'The code is invalid or expired.')
  return result
}
export function profileInput(body) {
  const result = {}
  for (const key of ['firstName','lastName','phoneNumber','jobTitle','username']) {
    if (typeof body?.[key] !== 'string' || body[key].trim().length > (key === 'phoneNumber' ? 30 : 100)) throw badRequest('INVALID_PROFILE', 'Check your profile fields.')
    result[key] = body[key].trim()
  }
  result.username = result.username.toLowerCase()
  if (!/^[a-z0-9][a-z0-9._-]{2,29}$/.test(result.username) || !result.firstName || !result.lastName || !/^\+?[\d ()-]{7,30}$/.test(result.phoneNumber)) throw badRequest('INVALID_PROFILE', 'Check your username, names and phone number.')
  return result
}
export async function uniqueUsername(tx, username, id) {
  if (await tx.account.findFirst({ where: { username, id: { not: id } } })) throw conflict('USERNAME_ALREADY_REGISTERED', 'That username is already registered.')
}
export async function completeChallenge(token, password, purpose, body = {}) {
  if (!isPasswordAcceptable(password)) throw badRequest('INVALID_PASSWORD', 'Use 8–128 characters with uppercase, lowercase, number and symbol.')
  if (typeof token !== 'string' || token.length < 32 || token.length > 256) throw gone()
  const passwordHash = await hashPassword(password)
  const result = await locked(async tx => {
    const c = await tx.platformChallenge.findUnique({ where: { grantHash: hashToken(token) }, include: { account: { include: { platformRole: true } } } })
    if (!c || c.purpose !== purpose || c.consumedAt || !c.verifiedAt || !c.grantExpiresAt || c.grantExpiresAt <= new Date() || !c.account ||
      c.account.email !== c.email || c.account.platformRole?.role !== c.role || c.account.platformRole.revokedAt || c.account.platformRole.suspendedAt ||
      purpose === 'INVITATION' && (c.account.platformRole.activatedAt || !invitationAccountEligible(c.account)) || purpose === 'RECOVERY' && (c.account.status !== 'ACTIVE' || !activeAssignment(c.account.platformRole))) throw gone()
    const linked = c.account.platformRole.customerAccessPreserved
    const activation = purpose === 'INVITATION'
    const profile = activation && !linked ? profileInput(body) : null
    if (activation && linked) {
      if (body.acceptPlatformRole !== true) throw badRequest('ACCEPTANCE_REQUIRED', 'Explicitly accept the assigned platform role to continue.')
      if (c.attempts >= 5) throw gone()
      if (typeof body.currentPassword !== 'string' || body.currentPassword.length > 256 || !await verifyPassword(body.currentPassword, c.account.passwordHash)) {
        await tx.platformChallenge.update({ where: { id: c.id }, data: { attempts: { increment: 1 } } })
        return { invalidCurrentPassword: true }
      }
      if (password.normalize('NFKC') === body.currentPassword.normalize('NFKC')) throw badRequest('SEPARATE_PASSWORD_REQUIRED', 'Choose an Admin Portal password different from your customer password.')
    }
    if (profile) {
      await uniqueUsername(tx, profile.username, c.accountId)
      await tx.account.update({ where: { id: c.accountId }, data: { passwordHash, username: profile.username, firstName: profile.firstName,
        lastName: profile.lastName, phoneNumber: profile.phoneNumber, emailVerifiedAt: new Date(), status: 'ACTIVE' } })
    }
    await tx.platformRoleAssignment.update({ where: { accountId: c.accountId }, data: {
      passwordHash, ...(activation ? { activatedAt: new Date(), ...(profile ? { jobTitle: profile.jobTitle } : {}) } : {}),
    } })
    await tx.platformChallenge.updateMany({ where: { accountId: c.accountId, consumedAt: null }, data: { consumedAt: new Date() } })
    await tx.session.updateMany({ where: { accountId: c.accountId, OR: [{ portal: 'PLATFORM' }, { portal: 'ORGANISATION', accessMode: 'ADMIN_PREVIEW' }], revokedAt: null }, data: { revokedAt: new Date() } })
    await platformAudit(tx, c.account.platformRole, activation ? 'PLATFORM_ADMIN_ACTIVATED' : 'PLATFORM_PASSWORD_RECOVERED')
    return { status: 'ACTIVE' }
  })
  if (result.invalidCurrentPassword) throw forbidden('CURRENT_PASSWORD_INVALID', 'Current customer password is incorrect.')
  return result
}
export async function resendInvitation(token, actor, adminId) {
  assertMailConfigured()
  return locked(async tx => {
    let c
    if (actor) {
      await requireCurrent(tx, actor, true)
      const a = await tx.platformRoleAssignment.findUnique({ where: { adminId } })
      if (!a || a.activatedAt || a.revokedAt || a.suspendedAt) throw notFound()
      c = await tx.platformChallenge.findFirst({ where: { accountId: a.accountId, purpose: 'INVITATION', consumedAt: null }, orderBy: { createdAt: 'desc' }, include: { account: true } })
    } else c = await invitationFor(tx, token)
    if (!c || c.verifiedAt || Date.now() - c.sentAt.getTime() < 60000) throw badRequest('RESEND_UNAVAILABLE', 'Wait before requesting another invitation code.')
    // Public resend keeps the existing link; privileged resend issues a fresh link.
    await tx.platformChallenge.update({ where: { id: c.id }, data: { consumedAt: new Date(), tokenHash: hashToken(generateOpaqueToken()) } })
    await issue(tx, c.account, 'INVITATION', c.role, actor ? undefined : token)
    await platformAudit(tx, actor ?? await tx.platformRoleAssignment.findUnique({ where: { accountId: c.accountId } }), 'PLATFORM_INVITATION_RESENT', (await tx.platformRoleAssignment.findUnique({ where: { accountId: c.accountId } })).adminId)
  })
}
export async function startRecovery(identifier) {
  assertMailConfigured()
  const end = expiry(10)
  const normalized = typeof identifier === 'string' ? identifier.trim().toLowerCase().slice(0,254) : ''
  return locked(async tx => {
    const account = await tx.account.findUnique({ where: normalized.includes('@') ? { email: normalized } : { username: normalized }, include: { platformRole: true } })
    if (account?.status === 'ACTIVE' && activeAssignment(account.platformRole)) {
      const { challenge } = await issue(tx, account, 'RECOVERY', account.platformRole.role)
      return { challengeId: challenge.id, expiresAt: challenge.expiresAt.toISOString() }
    }
    const c = await tx.platformChallenge.create({ data: { email: '', purpose: 'RECOVERY', tokenHash: hashToken(generateOpaqueToken()), codeHash: hashToken(generateOpaqueToken()), expiresAt: end } })
    return { challengeId: c.id, expiresAt: end.toISOString() }
  })
}
export async function resendRecovery(challengeId) {
  assertMailConfigured()
  return locked(async tx => {
    const c = await tx.platformChallenge.findUnique({ where: { id: typeof challengeId === 'string' ? challengeId : '' }, include: { account: { include: { platformRole: true } } } })
    if (!c || c.purpose !== 'RECOVERY' || c.consumedAt || c.verifiedAt || c.expiresAt <= new Date() || Date.now() - c.sentAt.getTime() < 60000) throw badRequest('RESEND_UNAVAILABLE', 'Wait or request a new reset code.')
    const end = expiry(10), code = generateCode()
    if (c.account?.status === 'ACTIVE' && activeAssignment(c.account.platformRole) && c.role === c.account.platformRole.role) await sendMail(c.email, code, '', false, `${c.id}-${Date.now()}`)
    await tx.platformChallenge.update({ where: { id: c.id }, data: { codeHash: codeVerifier(code, c.id), sentAt: new Date(), expiresAt: end, attempts: 0 } })
    return { challengeId: c.id, expiresAt: end.toISOString() }
  })
}
