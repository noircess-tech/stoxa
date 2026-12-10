import { isEmail, maximumPasswordLength } from './auth.validation.js'
import { sendEmailChangeNotice } from '../../integrations/email/resend.client.js'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { verifyPassword } from '../../utils/password.js'
import { generateCode, codeVerifier, verifierMatches } from '../../utils/tokens.js'
import { badRequest, forbidden, conflict } from '../../utils/AppError.js'
import { deliverCode } from './code-delivery.js'
import { activeAssignment, platformPassword, hasWorkspaceBypassPermission } from '../platform/platform-access.js'
import { asyncHandler } from '../../utils/asyncHandler.js'

function identity(req) {
  const session = req.platform?.session ?? req.session
  return { accountId: session.account.id, sessionId: session.id, admin: Boolean(req.platform || session.accessMode === 'ADMIN_PREVIEW') }
}
async function current(tx, id, password) {
  await tx.$queryRaw`SELECT "id" FROM "Account" WHERE "id" = ${id.accountId} FOR UPDATE`
  const account = await tx.account.findUnique({where:{id:id.accountId},include:{platformRole:true}})
  const session = await tx.session.findUnique({where:{id:id.sessionId}})
  if (!account || account.status !== 'ACTIVE' || !account.emailVerifiedAt || !session || session.accountId !== account.id || session.revokedAt || session.expiresAt <= new Date() || session.kind !== 'AUTHENTICATED' || (id.admin && !activeAssignment(account.platformRole)) || (session.accessMode === 'ADMIN_PREVIEW' && !hasWorkspaceBypassPermission(account.platformRole))) throw forbidden('SESSION_INVALID','Sign in again.')
  const hash = id.admin ? platformPassword(account) : account.passwordHash
  if (!hash || typeof password !== 'string' || !password || [...password].length > maximumPasswordLength || !await verifyPassword(password,hash)) throw forbidden('CURRENT_PASSWORD_INVALID','Current password is incorrect.')
  return account
}
export const requestEmailChange = asyncHandler(async (req,res) => {
  const id = identity(req)
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  if (email.length > 254 || !isEmail(email)) throw badRequest('INVALID_EMAIL','Enter a valid email address.')
  const code = generateCode(), challengeId = randomUUID()
  const expiresAt = new Date(Date.now()+10*60*1000)
  await prisma.$transaction(async tx => {
    const account = await current(tx,id,req.body?.currentPassword)
    if (account.email === email || await tx.account.findUnique({where:{email}})) throw conflict('EMAIL_UNAVAILABLE','Choose a different email address.')
    const previous = await tx.emailChangeChallenge.findUnique({where:{accountId:id.accountId}})
    if (previous && previous.expiresAt.getTime() - 9*60*1000 > Date.now()) throw conflict('RESEND_COOLDOWN','Wait 60 seconds before requesting another code.')
    await tx.emailChangeChallenge.deleteMany({where:{accountId:id.accountId}})
    await tx.emailChangeChallenge.create({data:{id:challengeId,accountId:id.accountId,sessionId:id.sessionId,oldEmail:account.email,newEmail:email,verifier:codeVerifier(code,challengeId),expiresAt}})
  })
  try {
    const delivery = await deliverCode(email,code,challengeId,{expiresInMinutes:10,purpose:'email-change'})
    if (delivery.channel === 'unconfigured') throw new Error('Email delivery unavailable')
  } catch {
    await prisma.emailChangeChallenge.deleteMany({where:{id:challengeId}})
    throw badRequest('EMAIL_DELIVERY_FAILED','Unable to deliver verification code.')
  }
  res.status(202).json({challengeId,expiresAt})
})
export const confirmEmailChange = asyncHandler(async (req,res) => {
  const id = identity(req)
  const {challengeId,code,currentPassword} = req.body ?? {}
  if (typeof challengeId !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(challengeId) || typeof code !== 'string' || !/^\d{6}$/.test(code)) throw badRequest('INVALID_CODE','Enter the verification code.')
  let result
  try {
    result = await prisma.$transaction(async tx => {
      const account = await current(tx,id,currentPassword)
      const row = await tx.emailChangeChallenge.findUnique({where:{id:challengeId}})
      if (!row || row.accountId !== id.accountId || row.sessionId !== id.sessionId || row.oldEmail !== account.email || row.expiresAt <= new Date() || row.attempts >= 5) return false
      if (!verifierMatches(code,row.id,row.verifier)) {
        await tx.emailChangeChallenge.update({where:{id:row.id},data:{attempts:{increment:1}}})
        return false
      }
      const now = new Date()
      await tx.account.update({where:{id:account.id},data:{email:row.newEmail,emailVerifiedAt:now}})
      await tx.emailChangeChallenge.deleteMany({where:{accountId:account.id}})
      await tx.session.updateMany({where:{accountId:account.id,revokedAt:null},data:{revokedAt:now}})
      await tx.authChallenge.updateMany({where:{accountId:account.id,consumedAt:null,invalidatedAt:null},data:{invalidatedAt:now}})
      await tx.platformChallenge.updateMany({where:{accountId:account.id,consumedAt:null},data:{consumedAt:now}})
      await tx.auditEvent.create({data:{portal:id.admin?'PLATFORM':'ORGANISATION',actorAccountId:account.id,...(id.admin ? {actorAdminId:account.platformRole.adminId,targetAdminId:account.platformRole.adminId} : {}),action:'ACCOUNT_EMAIL_CHANGED'}})
      return {oldEmail:row.oldEmail}
    })
  } catch(error) {
    if(error.code === 'P2002') throw conflict('EMAIL_UNAVAILABLE','Choose a different email address.')
    throw error
  }
  if (!result) throw badRequest('INVALID_CODE','Code is invalid or expired. Request a new code.')
  try { await sendEmailChangeNotice({to:result.oldEmail}) } catch { console.warn('Account email change notification delivery failed') }
  res.json({reauthenticationRequired:true})
})
