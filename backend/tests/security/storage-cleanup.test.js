import { it } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { app } from '../../src/app.js'
import { retryStorageCleanup } from '../../src/modules/storage/storage-cleanup.js'
import { accountObjectKey } from '../../src/modules/storage/storage.keys.js'
it('keeps referenced objects, deletes only unreferenced keys and backs off failed or invalid keys',async()=>{
  const keys=Array.from({length:3},()=>accountObjectKey('account-a','profile'))
  const jobs=[...keys,'invalid'].map(objectKey=>({objectKey,accountId:'account-a',category:'profile',attempts:0}))
  const deleted=[],retry=[],removed=[]
  const db={storageCleanupJob:{findMany:async()=>jobs,deleteMany:async({where})=>deleted.push(where.objectKey),updateMany:async({where,data})=>{assert.equal(data.attempts.increment,1);assert.ok(data.nextAttemptAt>Date.now());retry.push(where.objectKey)}},accountProfilePhoto:{findFirst:async({where})=>where.objectKey===keys[0]?{}:null},platformRoleAssignment:{findFirst:async()=>null}}
  const result=await retryStorageCleanup({db,remove:async key=>{removed.push(key);if(key===keys[2])throw Error('temporary failure')}})
  assert.deepEqual(result,{deleted:1,retained:1,retry:2})
  assert.deepEqual(deleted,keys.slice(0,2))
  assert.deepEqual(removed,keys.slice(1))
  assert.deepEqual(retry,[keys[2],'invalid'])
})
it('requires a cron secret and stays disabled without explicit activation',async()=>{
  const prior=process.env.CRON_SECRET,enabled=process.env.STORAGE_CLEANUP_ENABLED
  try{
    process.env.CRON_SECRET='local-test-only-cron-secret-123456789'
    process.env.STORAGE_CLEANUP_ENABLED='false'
    assert.equal((await request(app).get('/api/storage-cleanup/run')).status,401)
    assert.equal((await request(app).get('/api/storage-cleanup/run').set('Authorization','Bearer wrong')).status,401)
    assert.equal((await request(app).get('/api/storage-cleanup/run').set('Authorization','Bearer '+process.env.CRON_SECRET)).status,503)
  }finally{
    if(prior===undefined)delete process.env.CRON_SECRET;else process.env.CRON_SECRET=prior
    if(enabled===undefined)delete process.env.STORAGE_CLEANUP_ENABLED;else process.env.STORAGE_CLEANUP_ENABLED=enabled
  }
})
