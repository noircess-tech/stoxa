import { after, before, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { prisma } from '../../src/config/database.js'
import { hashToken } from '../../src/utils/tokens.js'
import { SESSION_COOKIE } from '../../src/modules/authentication/session.cookie.js'
import { csrfTokenFor } from '../../src/middleware/csrf.js'
import { errorHandler } from '../../src/middleware/errorHandler.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { createDocumentRoutes } from '../../src/modules/storage/documents.routes.js'
import { createDocumentService } from '../../src/modules/storage/documents.service.js'
import { retryDocumentCleanup } from '../../src/modules/storage/document-cleanup.js'
import { documentObjectKey, assertDocumentKey, validateDocument } from '../../src/modules/storage/document-policy.js'
const objects=new Map(), removed=[], accounts=[], organisations=[]
const service=createDocumentService({
  put:async(key,body)=>objects.set(key,Buffer.from(body)),
  get:async key=>{
    const bytes=objects.get(key)
    if(!bytes)throw Error('Missing object')
    return {ContentLength:bytes.length,Body:{transformToByteArray:async()=>bytes}}
  }
})
const app=express()
app.use(cookieParser(),express.json())
app.use('/api/organisations/:organisationId/documents/:moduleCode',createDocumentRoutes({service,enabled:()=>{}}))
app.use(errorHandler)
let a,b,staff,setup,platform,plan,first,second
const base=(org,module='INVENTORY')=>'/api/organisations/'+org.id+'/documents/'+module
async function actor(org,role='OWNER',kind='AUTHENTICATED',portal='ORGANISATION'){
  const account=await prisma.account.create({data:{email:randomUUID()+'@example.com',status:'ACTIVE',emailVerifiedAt:new Date()}})
  accounts.push(account.id)
  await prisma.organisationMembership.create({data:{accountId:account.id,organisationId:org.id,role,status:'ACTIVE'}})
  const token=randomBytes(32).toString('base64url')
  await prisma.session.create({data:{accountId:account.id,portal,kind,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+3600000)}})
  return {token,id:account.id}
}
async function org(){
  const row=await prisma.organisation.create({data:{name:'Storage test '+randomUUID()}})
  organisations.push(row.id)
  await prisma.subscription.create({data:{organisationId:row.id,planId:plan.id,billingCycle:'MONTHLY',status:'ACTIVE',currentPeriodEnd:new Date(Date.now()+86400000),effectiveEntitlements:{moduleCodes:['INVENTORY','FINANCE']}}})
  return row
}
const auth=(req,user)=>req.set('Authorization','Bearer '+user.token)
function upload(user,url,id=randomUUID(),name='sample.txt',body='synthetic data',type='text/plain'){
  return auth(request(app).post(url),user).field('category','general').field('operationId',id).attach('file',Buffer.from(body),{filename:name,contentType:type})
}
before(async()=>{
  resetRateLimits()
  plan=await prisma.subscriptionPlan.findUnique({where:{code:'STARTER'}})
  if(!plan)plan=await prisma.subscriptionPlan.create({data:{code:'STARTER',name:'Storage fixture',currency:'KES',monthlyPriceMinor:100,annualDiscountBps:0,includedUsers:5,moduleCodes:['INVENTORY']}})
  first=await org();second=await org()
  a=await actor(first);b=await actor(second);staff=await actor(first,'STAFF');setup=await actor(first,'ADMIN','SETUP');platform=await actor(first,'ADMIN','AUTHENTICATED','PLATFORM')
})
after(async()=>{
  await prisma.documentCleanupJob.deleteMany({where:{tenantId:{in:[first?.tenantId,second?.tenantId].filter(Boolean)}}})
  await prisma.documentAttachment.deleteMany({where:{organisationId:{in:organisations}}})
  await prisma.auditEvent.deleteMany({where:{organisationId:{in:organisations}}})
  await prisma.session.deleteMany({where:{accountId:{in:accounts}}})
  await prisma.organisationMembership.deleteMany({where:{organisationId:{in:organisations}}})
  await prisma.subscription.deleteMany({where:{organisationId:{in:organisations}}})
  await prisma.organisation.deleteMany({where:{id:{in:organisations}}})
  await prisma.account.deleteMany({where:{id:{in:accounts}}})
  await prisma.$disconnect()
})
it('denies other tenants, staff, setup and platform sessions and unentitled modules',async()=>{
  assert.equal((await auth(request(app).get(base(first)),b)).status,403)
  assert.equal((await auth(request(app).get(base(first)),staff)).status,403)
  assert.equal((await auth(request(app).get(base(first)),setup)).status,403)
  assert.equal((await auth(request(app).get(base(first)),platform)).status,401)
  assert.equal((await auth(request(app).get(base(first,'PROJECT')),a)).status,403)
  assert.equal((await request(app).post(base(first)).set('Cookie',SESSION_COOKIE+'='+a.token)).status,403)
  const result=await request(app).post(base(first)).set('Cookie',SESSION_COOKIE+'='+a.token).set('X-CSRF-Token',csrfTokenFor(a.token)).field('operationId',randomUUID()).field('category','general').attach('file',Buffer.from('sample'),{filename:'cookie.txt',contentType:'text/plain'})
  assert.equal(result.status,201,JSON.stringify(result.body))
})
it('scopes every document operation and makes retries idempotent',async()=>{
  const url=base(first),op=randomUUID()
  const created=await upload(a,url,op)
  assert.equal(created.status,201,JSON.stringify(created.body))
  const doc=created.body.attachment
  assert.ok(doc.id);assert.equal(Object.hasOwn(doc,'objectKey'),false)
  assert.equal((await upload(a,url,op)).body.attachment.id,doc.id)
  assert.equal((await upload(a,url,op,'sample.txt','different')).status,409)
  const read=await auth(request(app).get(url+'/'+doc.id+'/content'),a)
  assert.equal(read.status,200);assert.match(read.headers['content-disposition'],/^attachment;/)
  assert.equal(read.text??read.body.toString(),'synthetic data')
  for(const [user,path] of [[b,base(second)],[a,base(first,'FINANCE')]]) {
    assert.equal((await auth(request(app).get(path+'/'+doc.id+'/content'),user)).status,404)
    assert.equal((await upload(user,path+'/'+doc.id+'/replace')).status,404)
    assert.equal((await auth(request(app).post(path+'/'+doc.id+'/remove'),user)).status,404)
  }
  const next=await upload(a,url+'/'+doc.id+'/replace',randomUUID(),'updated.txt','replacement')
  assert.equal(next.status,200,JSON.stringify(next.body))
  const nextId=next.body.attachment.id
  assert.notEqual(nextId,doc.id)
  assert.equal((await auth(request(app).get(url+'/'+doc.id+'/content'),a)).status,404)
  assert.equal((await auth(request(app).post(url+'/'+nextId+'/remove'),a)).status,204)
  assert.equal((await auth(request(app).post(url+'/'+nextId+'/remove'),a)).status,204)
  assert.equal((await auth(request(app).get(url+'/'+nextId+'/content'),a)).status,404)
  const before=await prisma.documentAttachment.findUniqueOrThrow({where:{id:doc.id}})
  const after=await prisma.documentAttachment.findUniqueOrThrow({where:{id:nextId}})
  assertDocumentKey(before.objectKey,first.tenantId,'INVENTORY')
  assert.notEqual(before.objectKey,after.objectKey)
  assert.equal(await prisma.documentCleanupJob.count({where:{objectKey:{in:[before.objectKey,after.objectKey]}}}),2)
  await retryDocumentCleanup({remove:async key=>{removed.push(key);objects.delete(key)},limit:100})
  assert.ok(removed.includes(before.objectKey));assert.ok(removed.includes(after.objectKey))
  const active=await prisma.documentAttachment.findFirst({where:{organisationId:first.id,deletedAt:null}})
  assert.ok(objects.has(active.objectKey))
})
it('rejects forged content and storage scopes and denies expired subscriptions',async()=>{
  assert.equal((await upload(a,base(first),randomUUID(),'fake.pdf','not pdf','application/pdf')).status,400)
  assert.throws(()=>assertDocumentKey(documentObjectKey(second.tenantId,'INVENTORY'),first.tenantId,'INVENTORY'))
  assert.throws(()=>assertDocumentKey('tenants/'+first.tenantId+'/documents-INVENTORY/../secret',first.tenantId,'INVENTORY'))
  await prisma.subscription.update({where:{organisationId:second.id},data:{currentPeriodEnd:new Date(Date.now()-1000)}})
  assert.equal((await auth(request(app).get(base(second)),b)).status,403)
})
it('does not delete referenced or out-of-scope document objects',async()=>{
  const live=documentObjectKey(first.tenantId,'INVENTORY'),unused=documentObjectKey(first.tenantId,'INVENTORY'),other=documentObjectKey(second.tenantId,'INVENTORY')
  const jobs=[live,unused,other].map(objectKey=>({objectKey,tenantId:first.tenantId,moduleCode:'INVENTORY',attempts:0}))
  const deleted=[],retry=[],calls=[]
  const db={documentCleanupJob:{findMany:async()=>jobs,deleteMany:async({where})=>deleted.push(where.objectKey),updateMany:async({where})=>retry.push(where.objectKey)},documentAttachment:{findFirst:async({where})=>where.objectKey===live?{}:null}}
  assert.deepEqual(await retryDocumentCleanup({db,remove:async key=>calls.push(key)}),{deleted:1,retained:1,retry:1})
  assert.deepEqual(calls,[unused]);assert.deepEqual(retry,[other])
})
