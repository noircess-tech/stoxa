import { randomUUID, randomBytes } from 'node:crypto'
import { putPrivateObject, getPrivateObject, deletePrivateObject } from './r2.provider.js'

// Never touch existing objects. The diagnostic must also verify deletion.
export async function verifyR2Connection({put=putPrivateObject,get=getPrivateObject,remove=deletePrivateObject}={}) {
 const key='accounts/diagnostic/connection/'+randomUUID(), bytes=randomBytes(64)
 let failure
 try {
  await put(key,bytes,'application/octet-stream',{abortSignal:AbortSignal.timeout(10000)})
  const object=await get(key,{abortSignal:AbortSignal.timeout(10000)})
  if(object.ContentLength!==bytes.length || !Buffer.from(await object.Body.transformToByteArray()).equals(bytes)) throw new Error('R2 integrity verification failed.')
 } catch { failure=new Error('R2 write or read verification failed.') }
 try { await remove(key,{abortSignal:AbortSignal.timeout(10000)}) }
 catch { throw new Error('R2 diagnostic cleanup failed. Remove only this synthetic key: '+key) }
 if(failure)throw failure
 return {write:true,read:true,integrity:true,delete:true}
}
