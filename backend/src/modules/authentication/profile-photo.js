import { storePhoto, readPhoto, discardPhoto, queuePhotoCleanup, reservePhotoCleanup } from '../storage/profile-objects.js'
import { randomUUID } from 'node:crypto'
import multer from 'multer'
import sharp from 'sharp'
import { prisma } from '../../config/database.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { badRequest, forbidden, notFound } from '../../utils/AppError.js'

const path = '/api/auth/organisation/profile-photo'
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 2 * 1024 * 1024, files: 1, fields: 0, parts: 1 },
}).single('photo')

export function parsePhotoUpload(request, response, next) {
  upload(request, response, error => next(error
    ? badRequest('INVALID_PHOTO', 'Upload one PNG, JPEG or WebP photo up to 2 MiB.')
    : undefined))
}

function ownAccount(request) {
  if (!request.account?.emailVerifiedAt) throw forbidden('EMAIL_NOT_VERIFIED', 'Verify your email before updating your profile.')
  return request.account.id
}

export const readProfilePhoto = asyncHandler(async (request, response) => {
  const row = await prisma.accountProfilePhoto.findUnique({ where: { accountId: ownAccount(request) } })
  response.set('Cache-Control', 'private, no-store')
  if (!row) throw notFound()
  response.set('Content-Type', 'image/webp').set('X-Content-Type-Options', 'nosniff').send(await readPhoto(row.objectKey, row.accountId, 'profile', row.image))
})

export const uploadProfilePhoto = asyncHandler(async (request, response) => {
  const accountId = ownAccount(request)
  if (!request.file || !['image/jpeg', 'image/png', 'image/webp'].includes(request.file.mimetype)) {
    throw badRequest('INVALID_PHOTO', 'Upload a PNG, JPEG or WebP photo.')
  }
  let image
  try {
    const decoder = sharp(request.file.buffer, { limitInputPixels: 16000000, animated: false })
    const meta = await decoder.metadata()
    if (!['jpeg', 'png', 'webp'].includes(meta.format) || (meta.pages ?? 1) !== 1) throw new Error('Unsupported image')
    image = await decoder.rotate().resize(512, 512, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer()
  } catch {
    throw badRequest('INVALID_PHOTO', 'This file is not a supported image.')
  }

  const profilePhotoUrl = path + '?v=' + randomUUID()
  const objectKey = await storePhoto(accountId,'profile',image)
  let previous
  try { await prisma.$transaction(async tx => {
    // Lock writes on the account first so concurrent upload/removal is ordered.
    await tx.account.update({ where: { id: accountId }, data: { profilePhotoUrl }, select: { id: true } })
    previous = await tx.accountProfilePhoto.findUnique({where:{accountId}})
    await reservePhotoCleanup(tx,previous?.objectKey,accountId,'profile')
    const data = {image:objectKey ? null : image,objectKey}
    await tx.accountProfilePhoto.upsert({ where: { accountId }, create: { accountId, ...data }, update: data })
    if(objectKey) await tx.storageCleanupJob.deleteMany({where:{objectKey}})
    await tx.auditEvent.create({ data: { portal: 'ORGANISATION', actorAccountId: accountId, action: 'ORGANISATION_PROFILE_PHOTO_UPDATED' } })
  }) } catch(error) { await queuePhotoCleanup(objectKey,accountId,'profile'); throw error }
  await discardPhoto(previous?.objectKey,accountId,'profile')
  response.set('Cache-Control', 'no-store').json({ account: { profilePhotoUrl } })
})

export const removeProfilePhoto = asyncHandler(async (request, response) => {
  const accountId = ownAccount(request)
  let previous
  await prisma.$transaction(async tx => {
    await tx.account.update({ where: { id: accountId }, data: { profilePhotoUrl: null }, select: { id: true } })
    previous = await tx.accountProfilePhoto.findUnique({where:{accountId}})
    await reservePhotoCleanup(tx,previous?.objectKey,accountId,'profile')
    const removed = await tx.accountProfilePhoto.deleteMany({ where: { accountId } })
    if (removed.count) await tx.auditEvent.create({ data: { portal: 'ORGANISATION', actorAccountId: accountId, action: 'ORGANISATION_PROFILE_PHOTO_REMOVED' } })
  })
  await discardPhoto(previous?.objectKey,accountId,'profile')
  response.set('Cache-Control', 'no-store').json({ account: { profilePhotoUrl: null } })
})
