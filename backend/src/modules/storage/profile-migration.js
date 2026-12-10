import { createHash } from 'node:crypto'
import { storePhoto, readPhoto, queuePhotoCleanup } from './profile-objects.js'
const digest=bytes=>createHash('sha256').update(bytes).digest('hex')
const profiles=[
 {model:'accountProfilePhoto',bytesField:'image',keyField:'objectKey',category:'profile'},
 {model:'platformRoleAssignment',bytesField:'photo',keyField:'photoObjectKey',category:'admin-profile'},
]
export async function migrateProfilePhotos({db,apply=false,store=storePhoto,read=readPhoto,queue=queuePhotoCleanup,batchSize=25}={}) {
 if(!db||!Number.isInteger(batchSize)||batchSize<1||batchSize>100)throw new Error('Invalid migration configuration.')
 const results={}
 for(const {model,bytesField,keyField,category} of profiles) {
  const filter={[bytesField]:{not:null},[keyField]:null}
  if(!apply) {
   results[category]={pending:await db[model].count({where:filter}),migrated:0,concurrentChanges:0}
   continue
  }
  let cursor,migrated=0,concurrentChanges=0
  for(;;) {
   // Keyset pagination by immutable account ID; does not rely on the previous
   // row still satisfying the migration predicate after it was updated.
   const rows=await db[model].findMany({where:{...filter,...(cursor?{accountId:{gt:cursor}}:{})},orderBy:{accountId:'asc'},take:batchSize,select:{accountId:true,[bytesField]:true}})
   if(!rows.length)break
   for(const row of rows) {
    cursor=row.accountId
    const bytes=Buffer.from(row[bytesField])
    if(!bytes.length||bytes.length>2*1024*1024)throw new Error('Legacy photo size requires manual review.')
    const key=await store(row.accountId,category,bytes)
    if(!key)throw new Error('R2 configuration required.')
    try {
     const copy=await read(key,row.accountId,category,null)
     if(!copy||digest(copy)!==digest(bytes))throw new Error('Photo checksum mismatch.')
     const committed=await db.$transaction(async tx=>{
      const result=await tx[model].updateMany({where:{accountId:row.accountId,[keyField]:null,[bytesField]:bytes},data:{[keyField]:key}})
      if(result.count)await tx.storageCleanupJob.deleteMany({where:{objectKey:key}})
      return result.count===1
     })
     // A concurrent replacement/deletion wins; the reserved cleanup job will
     // remove only this newly uploaded, unreferenced object after its grace period.
     if(committed)migrated++
     else {await queue(key,row.accountId,category);concurrentChanges++}
    } catch(error) {await queue(key,row.accountId,category);throw error}
   }
  }
  results[category]={pending:await db[model].count({where:filter}),migrated,concurrentChanges}
 }
 return results
}
export async function verifyMigratedPhotos({db,read=readPhoto,batchSize=25}={}) {
 if(!db||!Number.isInteger(batchSize)||batchSize<1||batchSize>100)throw new Error('Invalid verification configuration.')
 const results={}
 for(const {model,bytesField,keyField,category} of profiles) {
  let cursor,verified=0,failed=0
  for(;;) {
   const rows=await db[model].findMany({where:{[keyField]:{not:null},...(cursor?{accountId:{gt:cursor}}:{})},orderBy:{accountId:'asc'},take:batchSize,select:{accountId:true,[bytesField]:true,[keyField]:true}})
   if(!rows.length)break
   for(const row of rows) {
    cursor=row.accountId
    try {
     const bytes=await read(row[keyField],row.accountId,category,null)
     if(!bytes?.length || row[bytesField]!=null && digest(bytes)!==digest(Buffer.from(row[bytesField])))throw new Error('Photo verification failed.')
     verified++
    } catch {failed++}
   }
  }
  results[category]={verified,failed,pending:await db[model].count({where:{[bytesField]:{not:null},[keyField]:null}})}
 }
 return results
}
