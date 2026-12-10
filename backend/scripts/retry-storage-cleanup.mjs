import { prisma } from '../src/config/database.js'
import { assertPhotoKey } from '../src/modules/storage/profile-objects.js'
import { deletePrivateObject } from '../src/modules/storage/r2.provider.js'
try {
 const jobs=await prisma.storageCleanupJob.findMany({where:{nextAttemptAt:{lte:new Date()}},orderBy:{nextAttemptAt:'asc'},take:100})
 for(const job of jobs) {
  try {
   if (!['profile','admin-profile'].includes(job.category)) throw new Error('Invalid category')
   assertPhotoKey(job.objectKey,job.accountId,job.category)
   const [account,admin]=await Promise.all([
    prisma.accountProfilePhoto.findFirst({where:{objectKey:job.objectKey}}),
    prisma.platformRoleAssignment.findFirst({where:{photoObjectKey:job.objectKey}})
   ])
   if(account||admin) { await prisma.storageCleanupJob.deleteMany({where:{objectKey:job.objectKey}}); continue }
   await deletePrivateObject(job.objectKey)
   await prisma.storageCleanupJob.deleteMany({where:{objectKey:job.objectKey}})
  } catch {
   await prisma.storageCleanupJob.updateMany({where:{objectKey:job.objectKey},data:{attempts:{increment:1},nextAttemptAt:new Date(Date.now()+Math.min(86400000,60000*2**Math.min(job.attempts,10)))}})
  }
 }
} finally { await prisma.$disconnect() }
