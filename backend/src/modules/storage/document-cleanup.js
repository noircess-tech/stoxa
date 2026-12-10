import { prisma } from '../../config/database.js'
import { assertDocumentKey } from './document-policy.js'
import { deletePrivateObject } from './r2.provider.js'
export async function retryDocumentCleanup({db=prisma,remove=deletePrivateObject,limit=10,budgetMs=8000}={}) {
  const started=Date.now(), result={deleted:0,retained:0,retry:0}
  const jobs=await db.documentCleanupJob.findMany({where:{nextAttemptAt:{lte:new Date()}},orderBy:{nextAttemptAt:'asc'},take:Math.min(limit,100)})
  for (const job of jobs) {
    if(Date.now()-started>=budgetMs) break
    try {
      assertDocumentKey(job.objectKey,job.tenantId,job.moduleCode)
      const active=await db.documentAttachment.findFirst({where:{objectKey:job.objectKey,deletedAt:null}})
      if(active) {
        await db.documentCleanupJob.deleteMany({where:{objectKey:job.objectKey}})
        result.retained++
        continue
      }
      await remove(job.objectKey,{abortSignal:AbortSignal.timeout(Math.max(1,Math.min(5000,budgetMs-(Date.now()-started))))})
      await db.documentCleanupJob.deleteMany({where:{objectKey:job.objectKey}})
      result.deleted++
    } catch {
      await db.documentCleanupJob.updateMany({where:{objectKey:job.objectKey},data:{attempts:{increment:1},nextAttemptAt:new Date(Date.now()+Math.min(86400000,60000*2**Math.min(job.attempts,10)))}})
      result.retry++
    }
  }
  return result
}
