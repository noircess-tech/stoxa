import { prisma } from '../../config/database.js'
import { accountObjectKey } from './storage.keys.js'
import { putPrivateObject, getPrivateObject, deletePrivateObject } from './r2.provider.js'
export function storageEnabled() {
 const keys=['R2_ACCOUNT_ID','R2_ACCESS_KEY_ID','R2_SECRET_ACCESS_KEY','R2_PRIVATE_BUCKET']
 if (!keys.some(key=>process.env[key])) return false
 if (!keys.every(key=>process.env[key])) throw new Error('Incomplete R2 configuration')
 return true
}
export function assertPhotoKey(key,accountId,category) {
 const prefix='accounts/'+accountId+'/'+category+'/'
 if (typeof key!=='string'||!key.startsWith(prefix)||!/^[a-f0-9-]{36}$/.test(key.slice(prefix.length))) throw new Error('Invalid profile photo scope')
}
export async function storePhoto(accountId,category,image) {
 if (!storageEnabled()) return null
 const key=accountObjectKey(accountId,category)
 await putPrivateObject(key,image,'image/webp')
 return key
}
export async function readPhoto(key,accountId,category,legacy) {
 if (!key) return legacy ? Buffer.from(legacy) : null
 assertPhotoKey(key,accountId,category)
 const object=await getPrivateObject(key)
 if (object.ContentLength>2*1024*1024) throw new Error('Profile photo exceeds size limit')
 return Buffer.from(await object.Body.transformToByteArray())
}
export async function discardPhoto(key,accountId,category) {
 if (!key) return
 assertPhotoKey(key,accountId,category)
 try { await deletePrivateObject(key) } catch {
  try { await prisma.storageCleanupJob.upsert({where:{objectKey:key},create:{objectKey:key,accountId,category},update:{}}) }
  catch { console.warn('Profile object cleanup could not be queued') }
 }
}
