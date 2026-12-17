import { storePhoto, readPhoto, discardPhoto, queuePhotoCleanup, reservePhotoCleanup } from '../storage/profile-objects.js'
import { requestEmailChange, confirmEmailChange } from '../authentication/email-change.js'
import { Router } from 'express'
import multer from 'multer'
import sharp from 'sharp'
import { prisma } from '../../config/database.js'
import { verifyPassword, hashPassword } from '../../utils/password.js'
import { isPasswordAcceptable } from '../authentication/auth.validation.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { badRequest, conflict, forbidden, notFound } from '../../utils/AppError.js'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import { loadPlatform, platformCsrf, platformPermission, accountView, platformAudit, platformPassword, activeAssignment, PLATFORM_ROLES, ORGANISATION_WORKSPACE_BYPASS } from './platform-access.js'
import { locked, requireCurrent, directoryView, inviteAdministrator, resendInvitation, profileInput, uniqueUsername } from './platform.service.js'

export const platformRoutes = Router()
platformRoutes.use((_req, res, next) => { res.set('Cache-Control','no-store'); next() })
platformRoutes.use(loadPlatform)
platformRoutes.use(createRateLimiter({ scope: 'platform:account', windowMs: 60000, max: 60, key: req => req.platform.assignment.adminId }))
platformRoutes.use((req,res,next) => req.method === 'GET' ? next() : platformCsrf(req,res,next))
platformRoutes.get('/account', platformPermission('account:read'), (req,res) => res.json({ account: accountView(req.platform.session.account, req.platform.assignment) }))
platformRoutes.post('/account/profile', platformPermission('account:profile'), asyncHandler(async (req,res) => {
  const input = profileInput(req.body)
  const account = await locked(async tx => {
    const a = await requireCurrent(tx, req.platform.assignment)
    await uniqueUsername(tx,input.username,a.accountId)
    const row = await tx.account.update({ where: { id:a.accountId }, data: { username:input.username, firstName:input.firstName,lastName:input.lastName,phoneNumber:input.phoneNumber } })
    const assignment = await tx.platformRoleAssignment.update({ where: { accountId:a.accountId }, data: { jobTitle:input.jobTitle } })
    await platformAudit(tx,a,'PLATFORM_PROFILE_UPDATED')
    return accountView(row,assignment)
  })
  res.json({account})
}))
platformRoutes.post('/account/password', platformPermission('account:password'), asyncHandler(async (req,res) => {
  if (typeof req.body?.currentPassword !== 'string' || req.body.currentPassword.length > 256 || !isPasswordAcceptable(req.body?.password)) throw badRequest('INVALID_PASSWORD','Check the current password and new password requirements.')
  const before = platformPassword(req.platform.session.account)
  if (!await verifyPassword(req.body.currentPassword,before)) throw forbidden('CURRENT_PASSWORD_INVALID','Current password is incorrect.')
  const passwordHash = await hashPassword(req.body.password)
  await locked(async tx => {
    const a = await requireCurrent(tx,req.platform.assignment)
    if (platformPassword({ ...a.account, platformRole: a }) !== before) throw conflict('PASSWORD_CHANGED','Sign in again before changing your password.')
    await tx.platformRoleAssignment.update({where:{accountId:a.accountId},data:{passwordHash}})
    await tx.session.updateMany({where:{accountId:a.accountId,OR:[{portal:'PLATFORM'},{portal:'ORGANISATION',accessMode:'ADMIN_PREVIEW'}],revokedAt:null},data:{revokedAt:new Date()}})
    await tx.platformChallenge.updateMany({where:{accountId:a.accountId,consumedAt:null},data:{consumedAt:new Date()}})
    await platformAudit(tx,a,'PLATFORM_PASSWORD_CHANGED')
  })
  res.sendStatus(204)
}))
const upload = multer({storage:multer.memoryStorage(),limits:{fileSize:2*1024*1024,files:1,fields:0,parts:1}}).single('photo')
platformRoutes.post('/account/profile-photo', platformPermission('account:photo'), (req,res,next) => upload(req,res,error => next(error ? badRequest('INVALID_PHOTO','Upload one PNG, JPEG or WebP photo up to 2 MiB.') : undefined)), asyncHandler(async (req,res) => {
  if (!req.file || !['image/jpeg','image/png','image/webp'].includes(req.file.mimetype)) throw badRequest('INVALID_PHOTO','Upload a PNG, JPEG or WebP photo.')
  let photo
  try {
    const image = sharp(req.file.buffer,{limitInputPixels:16000000,animated:false})
    const meta = await image.metadata()
    if (!['jpeg','png','webp'].includes(meta.format) || (meta.pages ?? 1) !== 1) throw new Error('Unsupported image')
    photo = await image.rotate().resize(512,512,{fit:'inside',withoutEnlargement:true}).webp({quality:80}).toBuffer()
  } catch { throw badRequest('INVALID_PHOTO','This file is not a supported image.') }
  const accountId = req.platform.assignment.accountId
  const photoObjectKey = await storePhoto(accountId,'admin-profile',photo)
  let previous, account
  try { account = await locked(async tx => {
    const a = await requireCurrent(tx,req.platform.assignment)
    previous = a.photoObjectKey
    await reservePhotoCleanup(tx,previous,accountId,'admin-profile')
    const row = await tx.platformRoleAssignment.update({where:{accountId:a.accountId},data:{photo:photoObjectKey ? null : photo,photoObjectKey,photoType:'image/webp',profilePhotoUrl:'/api/platform/account/profile-photo'}})
    if(photoObjectKey) await tx.storageCleanupJob.deleteMany({where:{objectKey:photoObjectKey}})
    await platformAudit(tx,a,'PLATFORM_PROFILE_PHOTO_UPDATED')
    return accountView(a.account,row)
  }) } catch(error) { await queuePhotoCleanup(photoObjectKey,accountId,'admin-profile'); throw error }
  await discardPhoto(previous,accountId,'admin-profile')
  res.json({account})
}))
platformRoutes.post('/account/profile-photo/remove', platformPermission('account:photo'), asyncHandler(async (req, res) => {
  let previous
  const account = await locked(async tx => {
    const assignment = await requireCurrent(tx, req.platform.assignment)
    previous = assignment.photoObjectKey
    if (!assignment.photo && !assignment.photoObjectKey && !assignment.profilePhotoUrl) return accountView(assignment.account, assignment)
    await reservePhotoCleanup(tx,previous,assignment.accountId,'admin-profile')
    const updated = await tx.platformRoleAssignment.update({
      where: { accountId: assignment.accountId },
      data: { photo: null, photoObjectKey: null, photoType: null, profilePhotoUrl: null },
    })
    await platformAudit(tx, assignment, 'PLATFORM_PROFILE_PHOTO_REMOVED')
    return accountView(assignment.account, updated)
  })
  await discardPhoto(previous,req.platform.assignment.accountId,'admin-profile')
  res.json({ account })
}))
platformRoutes.get('/account/profile-photo', platformPermission('account:read'), asyncHandler(async (req,res) => {
  const a = req.platform.assignment
  const photo = await readPhoto(a.photoObjectKey,a.accountId,'admin-profile',a.photo)
  if (!photo) throw notFound()
  res.set('Cache-Control','private, no-store').set('Content-Type','image/webp').set('X-Content-Type-Options','nosniff').send(photo)
}))
platformRoutes.use('/administrators',platformPermission('administrators:read'))
platformRoutes.param('adminId', (req,res,next,value) => {
  if (/^ADM-[A-Z0-9]{8}$/.test(value)) return next()
  if (!/^[a-f0-9-]{36}$/i.test(value)) return next(notFound())
  prisma.legacyAdminIdentifier.findUnique({where:{legacyId:value}}).then(row=>{
    if (!row) return next(notFound())
    req.params.adminId = row.adminId
    next()
  },next)
})
platformRoutes.get('/administrators',asyncHandler(async (req,res) => res.json({administrators:(await prisma.platformRoleAssignment.findMany({include:{account:true},orderBy:{createdAt:'asc'},take:500})).map(directoryView)})))
platformRoutes.get('/administrators/:adminId',asyncHandler(async (req,res) => {
  const a = await prisma.platformRoleAssignment.findUnique({where:{adminId:req.params.adminId},include:{account:true}})
  if (!a) throw notFound()
  res.json({administrator:directoryView(a)})
}))
platformRoutes.post('/administrators',platformPermission('administrators:invite'),asyncHandler(async (req,res) => res.status(201).json({administrator:await inviteAdministrator(req.platform.assignment,req.body?.email,req.body?.role)})))
platformRoutes.post('/administrators/:adminId/invitation/resend',platformPermission('administrators:resend'),asyncHandler(async (req,res) => {
  await resendInvitation(null,req.platform.assignment,req.params.adminId)
  res.sendStatus(202)
}))
export async function modifyAdministrator(actor,adminId,{role,action,reason},sessionId) {
  return locked(async tx => {
    await requireCurrent(tx,actor,true)
    // Validate session again inside the lifecycle lock: a parallel suspension wins.
    if (sessionId && !await tx.session.findFirst({where:{id:sessionId,portal:'PLATFORM',revokedAt:null,expiresAt:{gt:new Date()}}})) throw forbidden()
    const a = await tx.platformRoleAssignment.findUnique({where:{adminId},include:{account:true}})
    if (!a) throw notFound()
    if (a.accountId === actor.accountId) throw forbidden('SELF_MODIFICATION_DENIED','You cannot change your own role or status.')
    if (role && !PLATFORM_ROLES.includes(role) || !role && (!['SUSPEND','DEACTIVATE','REACTIVATE','CANCEL_INVITATION'].includes(action) || typeof reason !== 'string' || reason.trim().length < 3 || reason.length > 500)) throw badRequest('INVALID_ADMIN_ACTION','Provide an approved action and reason.')
    if (a.role === 'SUPER_ADMIN' && activeAssignment(a) && (role && role !== 'SUPER_ADMIN' || ['SUSPEND','DEACTIVATE','CANCEL_INVITATION'].includes(action))) {
      const count = await tx.platformRoleAssignment.count({where:{role:'SUPER_ADMIN',activatedAt:{not:null},suspendedAt:null,revokedAt:null,account:{status:'ACTIVE',emailVerifiedAt:{not:null}}}})
      if (count <= 1) throw conflict('LAST_SUPER_ADMIN','The last active Super Admin must be retained.')
    }
    if (role && !a.activatedAt) throw conflict('INVITATION_ROLE_LOCKED','Cancel the invitation and issue a new one for a different role.')
    if (action === 'SUSPEND' && (!a.activatedAt || a.revokedAt || a.suspendedAt) || action === 'REACTIVATE' && (!a.activatedAt || a.revokedAt || !a.suspendedAt) || action === 'CANCEL_INVITATION' && a.activatedAt || action === 'DEACTIVATE' && !a.activatedAt) throw conflict('INVALID_STATUS_TRANSITION','This action is not valid for the current administrator status.')
    const row = await tx.platformRoleAssignment.update({where:{adminId},data:role ? {role} : action === 'SUSPEND' ? {suspendedAt:new Date()} : action === 'REACTIVATE' ? {suspendedAt:null} : {revokedAt:new Date()},include:{account:true}})
    await tx.session.updateMany({where:{accountId:a.accountId,OR:[{portal:'PLATFORM'},{portal:'ORGANISATION',accessMode:'ADMIN_PREVIEW'}],revokedAt:null},data:{revokedAt:new Date()}})
    await tx.platformChallenge.updateMany({where:{accountId:a.accountId,consumedAt:null},data:{consumedAt:new Date()}})
    await platformAudit(tx,actor,role ? 'PLATFORM_ROLE_CHANGED' : `PLATFORM_ADMIN_${action}`,adminId, role ? {previousRole:a.role,nextRole:role} : {reason:reason.trim()})
    if (reason) await tx.auditEvent.create({data:{portal:'PLATFORM',actorAccountId:actor.accountId,actorAdminId:actor.adminId,targetAdminId:adminId,action:'PLATFORM_ADMIN_REASON',details:{reason:reason.trim()}}})
    return directoryView(row)
  })
}
platformRoutes.post('/administrators/:adminId/role',platformPermission('administrators:role'),asyncHandler(async (req,res) => {
  if (!PLATFORM_ROLES.includes(req.body?.role)) throw badRequest('INVALID_ROLE','Select an administrator role.')
  res.json({administrator:await modifyAdministrator(req.platform.assignment,req.params.adminId,{role:req.body.role},req.platform.session.id)})
}))
platformRoutes.post('/administrators/:adminId/lifecycle',platformPermission('administrators:lifecycle'),asyncHandler(async (req,res) => res.json({administrator:await modifyAdministrator(req.platform.assignment,req.params.adminId,{action:req.body?.action,reason:req.body?.reason},req.platform.session.id)})))

export async function updateAdministratorBypassPermission(actor, adminId, { permission, enabled }, sessionId) {
  if (permission !== ORGANISATION_WORKSPACE_BYPASS || typeof enabled !== 'boolean') {
    throw badRequest('INVALID_PERMISSION_UPDATE', 'Provide a supported permission and boolean state.')
  }
  return locked(async tx => {
    await requireCurrent(tx, actor, true)
    if (sessionId && !await tx.session.findFirst({ where: { id: sessionId, portal: 'PLATFORM', revokedAt: null, expiresAt: { gt: new Date() } } })) throw forbidden()
    const a = await tx.platformRoleAssignment.findUnique({ where: { adminId }, include: { account: true } })
    if (!a) throw notFound()
    if (a.role === 'ORGANISATION_ADMIN') throw conflict('PERMISSION_NOT_APPLICABLE', 'Organisation Admin uses the existing organisation membership flow.')
    if (a.revokedAt) throw conflict('INVALID_STATUS_TRANSITION', 'Deactivated administrators cannot be updated.')
    const granted = new Set(Array.isArray(a.grantedPermissions) ? a.grantedPermissions : [])
    const revoked = new Set(Array.isArray(a.revokedPermissions) ? a.revokedPermissions : [])
    if (enabled) {
      granted.add(ORGANISATION_WORKSPACE_BYPASS)
      revoked.delete(ORGANISATION_WORKSPACE_BYPASS)
    } else {
      granted.delete(ORGANISATION_WORKSPACE_BYPASS)
      revoked.add(ORGANISATION_WORKSPACE_BYPASS)
    }
    const row = await tx.platformRoleAssignment.update({
      where: { adminId },
      data: { grantedPermissions: [...granted], revokedPermissions: [...revoked] },
      include: { account: true },
    })
    if (!enabled) {
      await tx.session.updateMany({
        where: { accountId: a.accountId, portal: 'ORGANISATION', accessMode: 'ADMIN_PREVIEW', revokedAt: null },
        data: { revokedAt: new Date() },
      })
    }
    await platformAudit(tx, actor, enabled ? 'PLATFORM_PERMISSION_GRANTED' : 'PLATFORM_PERMISSION_REVOKED', adminId, { permission, enabled })
    return directoryView(row)
  })
}

platformRoutes.post('/administrators/:adminId/permissions', platformPermission('administrators:permissions'), asyncHandler(async (req, res) => {
  res.json({ administrator: await updateAdministratorBypassPermission(req.platform.assignment, req.params.adminId, req.body ?? {}, req.platform.session.id) })
}))

const emailChangeLimiter = createRateLimiter({scope:'platform:email-change',windowMs:900000,max:10,key:req=>req.platform.assignment.accountId})
platformRoutes.post('/account/email-change/request',platformPermission('account:profile'),emailChangeLimiter,requestEmailChange)
platformRoutes.post('/account/email-change/confirm',platformPermission('account:profile'),emailChangeLimiter,confirmEmailChange)
