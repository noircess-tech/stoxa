import 'dotenv/config'
import { randomUUID, randomBytes } from 'node:crypto'
import { putPrivateObject, getPrivateObject, deletePrivateObject } from '../src/modules/storage/r2.provider.js'
const bucket=process.env.R2_PRIVATE_BUCKET
if (!process.argv.includes('--verify') || !['stoxa-private','stoxa-private-preview'].includes(bucket) || ((bucket==='stoxa-private'||process.env.VERCEL_ENV==='production')&&!process.argv.includes('--confirm-production'))) {
  console.error('Specify --verify and, for stoxa-private or production, --confirm-production. This checks only one random synthetic object.')
  process.exit(1)
}
const key='accounts/diagnostic/connection/'+randomUUID(), bytes=randomBytes(64)
let attempted=false
try {
  attempted=true
  await putPrivateObject(key,bytes,'application/octet-stream',{abortSignal:AbortSignal.timeout(10000)})
  const object=await getPrivateObject(key,{abortSignal:AbortSignal.timeout(10000)})
  if(object.ContentLength!==bytes.length || !Buffer.from(await object.Body.transformToByteArray()).equals(bytes)) throw new Error('Integrity verification failed')
  console.log('R2 write/read/integrity verified.')
} catch {
  console.error('R2 verification failed. Check credentials, bucket scope and connectivity.')
  process.exitCode=1
} finally {
  if(attempted) try {
    await deletePrivateObject(key,{abortSignal:AbortSignal.timeout(10000)})
    console.log('Synthetic diagnostic object removed.')
  } catch { console.error('Diagnostic cleanup failed. Remove only this key: '+key); process.exitCode=1 }
}
