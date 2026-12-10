import 'dotenv/config'
import { randomUUID, randomBytes } from 'node:crypto'
import { putPrivateObject, getPrivateObject, deletePrivateObject } from '../src/modules/storage/r2.provider.js'

if (process.env.VERCEL_ENV === 'production' || process.env.R2_PRIVATE_BUCKET !== 'stoxa-private-preview') {
  console.error('Refusing to test anything except stoxa-private-preview.')
  process.exit(1)
}
if (!process.argv.includes('--verify-preview')) {
  console.error('Pass --verify-preview to create, read and remove one synthetic test object.')
  process.exit(1)
}

const key = 'accounts/preview-check/diagnostic/' + randomUUID()
const bytes = randomBytes(64)
let attempted = false
try {
  attempted = true
  await putPrivateObject(key, bytes, 'application/octet-stream')
  const result = await getPrivateObject(key)
  const actual = Buffer.from(await result.Body.transformToByteArray())
  if (!actual.equals(bytes)) throw new Error('CHECKSUM_MISMATCH')
  console.log('R2 preview write and read verified.')
} catch {
  console.error('R2 preview verification failed. Check bucket scope, credentials and connectivity.')
  process.exitCode = 1
} finally {
  if (attempted) {
    try {
      await deletePrivateObject(key, { abortSignal: AbortSignal.timeout(15000) })
      console.log('Synthetic test object cleanup completed.')
    } catch {
      console.error('Test object cleanup failed. Remove this diagnostic key manually: ' + key)
      process.exitCode = 1
    }
  }
}
