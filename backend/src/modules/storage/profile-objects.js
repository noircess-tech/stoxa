import { accountObjectKey, assertPhotoKey } from './storage.keys.js'
import { putPrivateObject, getPrivateObject, deletePrivateObject } from './r2.provider.js'
export function storageEnabled() {
 const keys=['R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_PRIVATE_BUCKET']
 if (!keys.some(key=>process.env[key])) return false
 if (!keys.every(key=>process.env[key])) throw new Error('Incomplete R2 configuration')
 return true
}
export { assertPhotoKey } from './storage.keys.js'
export async function storePhoto(accountId,category,image) {
 if (!storageEnabled()) return null
 const key=accountObjectKey(accountId,category)
 const { prisma }=await import('../../config/database.js')
 await reservePhotoCleanup(prisma,key,accountId,category,3600000)
 await putPrivateObject(key,image,'image/webp',{abortSignal:AbortSignal.timeout(10000)})
 return key
}
export async function readPhoto(key,accountId,category,legacy) {
 if (!key) return legacy ? Buffer.from(legacy) : null
 assertPhotoKey(key,accountId,category)
 const object=await getPrivateObject(key,{abortSignal:AbortSignal.timeout(10000)})
 if (!Number.isSafeInteger(object.ContentLength)||object.ContentLength<1||object.ContentLength>2*1024*1024) throw new Error('Invalid profile photo size')
 const bytes=Buffer.from(await object.Body.transformToByteArray())
 if(bytes.length!==object.ContentLength)throw new Error('Invalid profile photo length')
 return bytes
}
export async function reservePhotoCleanup(tx,key,accountId,category,delayMs=0) {
 if(!key)return
 assertPhotoKey(key,accountId,category)
 await tx.storageCleanupJob.upsert({where:{objectKey:key},create:{objectKey:key,accountId,category,nextAttemptAt:new Date(Date.now()+delayMs)},update:{nextAttemptAt:new Date(Date.now()+delayMs)}})
}
// On an ambiguous database commit, never delete the newly uploaded object
// immediately. The retry worker checks committed references before deletion.
export async function queuePhotoCleanup(key,accountId,category) {
 if (!key) return
 assertPhotoKey(key,accountId,category)
 try {
  const { prisma } = await import('../../config/database.js')
  await reservePhotoCleanup(prisma,key,accountId,category,3600000)
 } catch { console.warn('Profile object cleanup could not be queued') }
}
export async function discardPhoto(key,accountId,category) {
 if (!key) return
 assertPhotoKey(key,accountId,category)
 try { await deletePrivateObject(key,{abortSignal:AbortSignal.timeout(5000)}) } catch { await queuePhotoCleanup(key,accountId,category) }
}
