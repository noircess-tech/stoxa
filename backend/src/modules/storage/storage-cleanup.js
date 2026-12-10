import { prisma } from '../../config/database.js'
import { assertPhotoKey } from './storage.keys.js'
import { deletePrivateObject } from './r2.provider.js'

export async function retryStorageCleanup({db=prisma,remove=deletePrivateObject,limit=10,budgetMs=18000}={}) {
  const started=Date.now()
  const jobs=await db.storageCleanupJob.findMany({where:{nextAttemptAt:{lte:new Date()}},orderBy:{nextAttemptAt:'asc'},take:Math.min(limit,100)})
  const result={deleted:0,retained:0,retry:0}
  for(const job of jobs) {
    if(Date.now()-started>=budgetMs) break
    try {
      assertPhotoKey(job.objectKey,job.accountId,job.category)
      const [account,admin]=await Promise.all([
        db.accountProfilePhoto.findFirst({where:{objectKey:job.objectKey}}),
        db.platformRoleAssignment.findFirst({where:{photoObjectKey:job.objectKey}})
      ])
      if(account||admin) {
        await db.storageCleanupJob.deleteMany({where:{objectKey:job.objectKey}})
        result.retained++
        continue
      }
      await remove(job.objectKey,{abortSignal:AbortSignal.timeout(Math.max(1,Math.min(5000,budgetMs-(Date.now()-started))))})
      await db.storageCleanupJob.deleteMany({where:{objectKey:job.objectKey}})
      result.deleted++
    } catch {
      await db.storageCleanupJob.updateMany({where:{objectKey:job.objectKey},data:{attempts:{increment:1},nextAttemptAt:new Date(Date.now()+Math.min(86400000,60000*2**Math.min(job.attempts,10)))}})
      result.retry++
    }
  }
  return result
}
