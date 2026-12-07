import { Router } from 'express'
import { prisma } from '../../config/database.js'
import { env } from '../../config/env.js'
import { generateOpaqueToken, hashToken } from '../../utils/tokens.js'
import { verifyPassword, hashPassword } from '../../utils/password.js'
import { badRequest, unauthenticated, forbidden } from '../../utils/AppError.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import { PLATFORM_COOKIE, platformPassword, activeAssignment, loadPlatform, platformCsrf, platformPayload, platformCookieOptions, platformAudit } from './platform-access.js'

export const platformAuthRoutes = Router()
const limit = createRateLimiter({ scope: 'platform:login', windowMs: 900000, max: 10 })
let dummyHash
platformAuthRoutes.use((_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
platformAuthRoutes.post('/login', limit, asyncHandler(async (req, res) => {
  const identifier = typeof req.body?.identifier === 'string' ? req.body.identifier.trim().toLowerCase() : ''
  const password = req.body?.password
  if (!identifier || identifier.length > 254 || typeof password !== 'string' || password.length > 256) throw badRequest('INVALID_CREDENTIALS', 'Enter your username or email and password.')
  const account = await prisma.account.findUnique({ where: identifier.includes('@') ? { email: identifier } : { username: identifier }, include: { platformRole: true } })
  dummyHash ??= hashPassword(generateOpaqueToken())
  const valid = await verifyPassword(password, (account ? platformPassword(account) : null) ?? await dummyHash)
  if (!valid || !account?.platformRole) throw unauthenticated('INVALID_CREDENTIALS', 'Check your username or email and password.')
  if (account.status !== 'ACTIVE' || !account.emailVerifiedAt || !activeAssignment(account.platformRole)) throw forbidden('ADMIN_NOT_ACTIVE', 'This administrator account is not active.')
  const token = generateOpaqueToken()
  const session = await prisma.$transaction(async tx => {
    // Re-read under a shared admin-lifecycle lock before creating a session.
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('platform-admin-lifecycle', 0))::text`
    const current = await tx.account.findUnique({ where: { id: account.id }, include: { platformRole: true } })
    if (current.status !== 'ACTIVE' || !activeAssignment(current.platformRole) || platformPassword(current) !== platformPassword(account)) throw unauthenticated()
    const created = await tx.session.create({ data: { accountId: account.id, tokenHash: hashToken(token), portal: 'PLATFORM', kind: 'AUTHENTICATED',
      expiresAt: new Date(Date.now() + Math.min(env.sessionTtlMinutes, 60) * 60000) }, include: { account: { include: { platformRole: true } } } })
    await platformAudit(tx, current.platformRole, 'PLATFORM_SIGNED_IN')
    return created
  })
  res.cookie(PLATFORM_COOKIE, token, { ...platformCookieOptions(), expires: session.expiresAt })
  res.json(platformPayload(session, token))
}))
platformAuthRoutes.get('/session', loadPlatform, (req, res) => res.json(platformPayload(req.platform.session, req.platform.token)))
platformAuthRoutes.post('/logout', loadPlatform, platformCsrf, asyncHandler(async (req, res) => {
  await prisma.$transaction(async tx => {
    await tx.session.update({ where: { id: req.platform.session.id }, data: { revokedAt: new Date() } })
    await platformAudit(tx, req.platform.assignment, 'PLATFORM_SIGNED_OUT')
  })
  res.clearCookie(PLATFORM_COOKIE, platformCookieOptions()).sendStatus(204)
}))
platformAuthRoutes.post('/session/refresh', loadPlatform, platformCsrf, asyncHandler(async (req, res) => {
  const token = generateOpaqueToken()
  const session = await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended('platform-admin-lifecycle', 0))::text`
    const current = await tx.account.findUnique({ where: { id: req.platform.session.accountId }, include: { platformRole: true } })
    if (current.status !== 'ACTIVE' || !activeAssignment(current.platformRole)) throw unauthenticated()
    const consumed = await tx.session.updateMany({ where: { id: req.platform.session.id, revokedAt: null, expiresAt: { gt: new Date() } }, data: { revokedAt: new Date() } })
    if (consumed.count !== 1) throw unauthenticated()
    return tx.session.create({ data: { accountId: current.id, portal: 'PLATFORM', kind: 'AUTHENTICATED', tokenHash: hashToken(token),
      expiresAt: new Date(Date.now() + Math.min(env.sessionTtlMinutes, 60) * 60000) }, include: { account: { include: { platformRole: true } } } })
  })
  res.cookie(PLATFORM_COOKIE, token, { ...platformCookieOptions(), expires: session.expiresAt }).json(platformPayload(session, token))
}))

const challengeLimit = createRateLimiter({ scope: 'platform:challenge', windowMs: 900000, max: 20 })
platformAuthRoutes.use(['/invitations','/password-reset'], challengeLimit)
platformAuthRoutes.get('/invitations/validate', asyncHandler(async (req, res) => {
  const { invitationFor, invitationView } = await import('./platform.service.js')
  res.json({ invitation: invitationView(await invitationFor(prisma, req.query.token)) })
}))
platformAuthRoutes.post('/invitations/verify', asyncHandler(async (req, res) => {
  const { verifyChallenge } = await import('./platform.service.js')
  res.json(await verifyChallenge(req.body?.token, req.body?.code, 'INVITATION'))
}))
platformAuthRoutes.post('/invitations/resend', asyncHandler(async (req, res) => {
  const { resendInvitation } = await import('./platform.service.js')
  await resendInvitation(req.body?.token)
  res.sendStatus(202)
}))
platformAuthRoutes.post('/invitations/complete', asyncHandler(async (req, res) => {
  const { completeChallenge } = await import('./platform.service.js')
  res.json(await completeChallenge(req.body?.setupToken, req.body?.password, 'INVITATION', req.body))
}))
platformAuthRoutes.post('/password-reset/request', asyncHandler(async (req, res) => {
  const { startRecovery, assertMailConfigured, expiry } = await import('./platform.service.js')
  const { randomUUID } = await import('node:crypto')
  assertMailConfigured()
  // Provider rejection must not reveal whether the requested identifier exists.
  let result
  try { result = await startRecovery(req.body?.identifier) }
  catch { result = { challengeId: randomUUID(), expiresAt: expiry(10).toISOString() } }
  res.status(202).json(result)
}))
platformAuthRoutes.post('/password-reset/resend', asyncHandler(async (req, res) => {
  const { resendRecovery } = await import('./platform.service.js')
  res.status(202).json(await resendRecovery(req.body?.challengeId))
}))
platformAuthRoutes.post('/password-reset/verify', asyncHandler(async (req, res) => {
  const { verifyChallenge } = await import('./platform.service.js')
  res.json(await verifyChallenge(req.body?.challengeId, req.body?.code, 'RECOVERY'))
}))
platformAuthRoutes.post('/password-reset/complete', asyncHandler(async (req, res) => {
  const { completeChallenge } = await import('./platform.service.js')
  await completeChallenge(req.body?.resetToken, req.body?.password, 'RECOVERY')
  res.sendStatus(204)
}))
