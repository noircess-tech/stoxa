import { prisma } from '../src/config/database.js'
import { storageEnabled, storePhoto, readPhoto, discardPhoto, queuePhotoCleanup } from '../src/modules/storage/profile-objects.js'
import { createHash } from 'node:crypto'
const apply = process.argv.includes('--apply')
if (apply && (!process.argv.includes('--r2-verified') || ((process.env.R2_PRIVATE_BUCKET==='stoxa-private'||process.env.VERCEL_ENV==='production'||process.env.NODE_ENV==='production')&&!process.argv.includes('--confirm-production')))) {
 console.error('Migration requires successful R2 verification, --r2-verified and explicit --confirm-production for production. Dry run is the default.')
 process.exit(1)
}
const digest = bytes => createHash('sha256').update(bytes).digest('hex')
async function migrate(model, bytesField, keyField, category) {
 let cursor, migrated=0, skipped=0
 for (;;) {
  const rows=await model.findMany({where:{[bytesField]:{not:null},[keyField]:null},orderBy:{accountId:'asc'},take:25,...(cursor?{cursor:{accountId:cursor},skip:1}:{})})
  if (!rows.length) break
  for (const row of rows) {
   cursor=row.accountId
   if (!apply) { skipped++; continue }
   const bytes=Buffer.from(row[bytesField])
   const key=await storePhoto(row.accountId,category,bytes)
   if (!key) throw new Error('R2 required')
   try {
    const copy=await readPhoto(key,row.accountId,category,null)
    if (digest(copy)!==digest(bytes)) throw new Error('Photo checksum mismatch')
    // Compare-and-set prevents replacing a concurrent upload or deletion.
    // Retain the original bytes until a separately approved cleanup.
    const result=await model.updateMany({where:{accountId:row.accountId,[keyField]:null,[bytesField]:bytes},data:{[keyField]:key}})
    if (!result.count) { await discardPhoto(key,row.accountId,category); skipped++ }
    else migrated++
   } catch(error) { await queuePhotoCleanup(key,row.accountId,category); throw error }
  }
 }
 console.log(category, {migrated,skipped,dryRun:!apply})
}
try {
 if (apply && !storageEnabled()) throw new Error('R2 configuration required')
 await migrate(prisma.accountProfilePhoto,'image','objectKey','profile')
 await migrate(prisma.platformRoleAssignment,'photo','photoObjectKey','admin-profile')
} finally { await prisma.$disconnect() }
