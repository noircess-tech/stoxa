import { after, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../src/config/database.js'
import { migrateProfilePhotos,verifyMigratedPhotos } from '../../src/modules/storage/profile-migration.js'
import { verifyR2Connection } from '../../src/modules/storage/r2-diagnostic.js'
import { accountObjectKey } from '../../src/modules/storage/storage.keys.js'
const objects=new Map(),accounts=[]
const bytes=Buffer.from('synthetic image bytes')
const store=async(accountId,category,body)=>{
 const key=accountObjectKey(accountId,category)
 objects.set(key,Buffer.from(body))
 await prisma.storageCleanupJob.create({data:{objectKey:key,accountId,category,nextAttemptAt:new Date(Date.now()+3600000)}})
 return key
}
const read=async(key)=>objects.get(key)
const queue=async()=>{}
async function account(){
 const row=await prisma.account.create({data:{email:randomUUID()+'@example.test',status:'ACTIVE',emailVerifiedAt:new Date()}})
 accounts.push(row.id)
 return row
}
after(async()=>{
 await prisma.storageCleanupJob.deleteMany({where:{accountId:{in:accounts}}})
 await prisma.accountProfilePhoto.deleteMany({where:{accountId:{in:accounts}}})
 await prisma.platformRoleAssignment.deleteMany({where:{accountId:{in:accounts}}})
 await prisma.account.deleteMany({where:{id:{in:accounts}}})
 await prisma.$disconnect()
})
it('diagnostic verifies only a synthetic object and removes it even when integrity fails',async()=>{
 const map=new Map()
 const adapter={put:async(key,value)=>map.set(key,value),get:async key=>({ContentLength:map.get(key).length,Body:{transformToByteArray:async()=>map.get(key)}}),remove:async key=>map.delete(key)}
 assert.deepEqual(await verifyR2Connection(adapter),{write:true,read:true,integrity:true,delete:true})
 assert.equal(map.size,0)
 await assert.rejects(verifyR2Connection({...adapter,get:async()=>({ContentLength:64,Body:{transformToByteArray:async()=>Buffer.alloc(64)}})}),/verification failed/i)
 assert.equal(map.size,0)
})
it('dry run, checksum migration, retry and verification preserve old image bytes',async()=>{
 const a=await account(),b=await account()
 await prisma.accountProfilePhoto.create({data:{accountId:a.id,image:bytes}})
 await prisma.platformRoleAssignment.create({data:{accountId:b.id,role:'SUPER_ADMIN',photo:bytes,photoType:'image/webp'}})
 const dry=await migrateProfilePhotos({db:prisma,store,read,queue})
 assert.equal(dry.profile.pending,1);assert.equal(dry['admin-profile'].pending,1);assert.equal(objects.size,0)
 const result=await migrateProfilePhotos({db:prisma,apply:true,store,read,queue,batchSize:1})
 assert.equal(result.profile.migrated,1);assert.equal(result['admin-profile'].migrated,1)
 const profile=await prisma.accountProfilePhoto.findUniqueOrThrow({where:{accountId:a.id}})
 const admin=await prisma.platformRoleAssignment.findUniqueOrThrow({where:{accountId:b.id}})
 assert.deepEqual(Buffer.from(profile.image),bytes);assert.deepEqual(Buffer.from(admin.photo),bytes)
 assert.equal(await prisma.storageCleanupJob.count({where:{objectKey:{in:[profile.objectKey,admin.photoObjectKey]}}}),0)
 assert.equal((await migrateProfilePhotos({db:prisma,apply:true,store,read,queue})).profile.migrated,0)
 const checked=await verifyMigratedPhotos({db:prisma,read,batchSize:1})
 assert.deepEqual(checked.profile,{verified:1,failed:0,pending:0})
 assert.deepEqual(checked['admin-profile'],{verified:1,failed:0,pending:0})
 objects.set(profile.objectKey,Buffer.from('corrupt'))
 assert.equal((await verifyMigratedPhotos({db:prisma,read})).profile.failed,1)
 objects.set(profile.objectKey,bytes)
})
it('preserves original row after checksum failure and leaves cleanup reservation',async()=>{
 const a=await account()
 await prisma.accountProfilePhoto.create({data:{accountId:a.id,image:bytes}})
 await assert.rejects(migrateProfilePhotos({db:prisma,apply:true,store,read:async()=>Buffer.from('bad'),queue}),/checksum mismatch/i)
 const row=await prisma.accountProfilePhoto.findUniqueOrThrow({where:{accountId:a.id}})
 assert.equal(row.objectKey,null);assert.deepEqual(Buffer.from(row.image),bytes)
 assert.equal(await prisma.storageCleanupJob.count({where:{accountId:a.id}}),1)
 // Remove only our isolated fixture so a repeat or later test is unaffected.
 await prisma.accountProfilePhoto.delete({where:{accountId:a.id}})
})
