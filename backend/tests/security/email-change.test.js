import { after, beforeEach, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomBytes, randomUUID } from 'node:crypto'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { hashPassword } from '../../src/utils/password.js'
import { hashToken } from '../../src/utils/tokens.js'
import { csrfTokenFor } from '../../src/middleware/csrf.js'
import { resetRateLimits } from '../../src/middleware/rateLimiter.js'
import { readDeliveredCode, clearDeliveredCodes } from '../../src/modules/authentication/code-delivery.js'
import { SESSION_COOKIE } from '../../src/modules/authentication/session.cookie.js'
import { PLATFORM_COOKIE } from '../../src/modules/platform/platform-access.js'

const password = 'Customer-fixture-92!'
const adminPassword = 'Admin-fixture-92!'
const ids = []
const email = () => randomUUID() + '@example.com'
async function account(role) {
  const row = await prisma.account.create({data:{email:email(),status:'ACTIVE',emailVerifiedAt:new Date(),passwordHash:await hashPassword(password)}})
  ids.push(row.id)
  if (role) {
    const assignment = await prisma.platformRoleAssignment.create({data:{accountId:row.id,role,customerAccessPreserved:true,activatedAt:new Date(),passwordHash:await hashPassword(adminPassword)}})
    assert.match(assignment.adminId,/^ADM-[A-Z0-9]{8}$/)
  }
  return row
}
async function session(accountId, portal='ORGANISATION',kind='AUTHENTICATED') {
  const token = randomBytes(32).toString('base64url')
  const row = await prisma.session.create({data:{accountId,portal,kind,tokenHash:hashToken(token),expiresAt:new Date(Date.now()+600000)}})
  return {token,id:row.id,portal}
}
function post(s,action,body,{cookie=false,csrf=true}={}) {
  const path = s.portal === 'PLATFORM' ? '/api/platform/account/email-change/' : '/api/auth/organisation/email-change/'
  const call = request(app).post(path+action).send(body)
  if (cookie || s.portal==='PLATFORM') {
    call.set('Cookie',(s.portal==='PLATFORM'?PLATFORM_COOKIE:SESSION_COOKIE)+'='+s.token)
    if (csrf) call.set('X-CSRF-Token',csrfTokenFor(s.token))
  } else call.set('Authorization','Bearer '+s.token)
  return call
}
beforeEach(()=>{resetRateLimits();clearDeliveredCodes()})
after(async()=>{
  await prisma.auditEvent.deleteMany({where:{actorAccountId:{in:ids}}})
  await prisma.emailChangeChallenge.deleteMany({where:{accountId:{in:ids}}})
  await prisma.session.deleteMany({where:{accountId:{in:ids}}})
  await prisma.platformRoleAssignment.deleteMany({where:{accountId:{in:ids}}})
  await prisma.account.deleteMany({where:{id:{in:ids}}})
  await prisma.$disconnect()
})
it('changes a verified email with mobile bearer authentication and revokes every session across both portals',async()=>{
  const a=await account('SUPER_ADMIN'), s=await session(a.id), admin=await session(a.id,'PLATFORM'), other=await session(a.id)
  const next=email()
  const start=await post(s,'request',{email:next.toUpperCase(),currentPassword:password})
  assert.equal(start.status,202,JSON.stringify(start.body))
  const code=readDeliveredCode(start.body.challengeId)
  assert.match(code,/^\d{6}$/)
  const row=await prisma.emailChangeChallenge.findUniqueOrThrow({where:{id:start.body.challengeId}})
  assert.notEqual(row.verifier,code)
  const confirm={challengeId:row.id,code,currentPassword:password}
  assert.equal((await post(other,'confirm',confirm)).status,400)
  assert.equal((await post(s,'confirm',confirm)).status,200)
  assert.equal((await prisma.account.findUniqueOrThrow({where:{id:a.id}})).email,next)
  assert.equal(await prisma.session.count({where:{accountId:a.id,revokedAt:null}}),0)
  assert.equal(await prisma.emailChangeChallenge.count({where:{accountId:a.id}}),0)
  assert.equal(await prisma.auditEvent.count({where:{actorAccountId:a.id,action:'ACCOUNT_EMAIL_CHANGED'}}),1)
  assert.equal((await post(s,'confirm',confirm)).status,401)
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',PLATFORM_COOKIE+'='+admin.token)).status,401)
})
it('rejects setup sessions, invalid passwords, duplicate addresses and cookie requests without CSRF',async()=>{
  const a=await account(), b=await account(), s=await session(a.id), setup=await session(a.id,'ORGANISATION','SETUP')
  const body={email:email(),currentPassword:password}
  assert.equal((await post(setup,'request',body)).status,403)
  assert.equal((await post(s,'request',body,{cookie:true,csrf:false})).status,403)
  assert.equal((await post(s,'request',{...body,currentPassword:'wrong'})).status,403)
  assert.equal((await post(s,'request',{...body,email:b.email})).status,409)
  assert.equal(await prisma.emailChangeChallenge.count({where:{accountId:a.id}}),0)
})
it('binds the challenge to its account, limits guesses and rejects expired codes',async()=>{
  const a=await account(),b=await account(),s=await session(a.id),other=await session(b.id)
  const start=await post(s,'request',{email:email(),currentPassword:password})
  assert.equal(start.status,202,JSON.stringify(start.body))
  const challengeId=start.body.challengeId,code=readDeliveredCode(challengeId)
  const confirm={challengeId,code,currentPassword:password}
  assert.equal((await post(other,'confirm',confirm)).status,400)
  assert.equal((await post(s,'request',{email:email(),currentPassword:password})).status,409)
  for(let n=0;n<5;n++) assert.equal((await post(s,'confirm',{...confirm,code:code==='000000'?'111111':'000000'})).status,400)
  assert.equal((await post(s,'confirm',confirm)).status,400)
  assert.equal((await prisma.emailChangeChallenge.findUniqueOrThrow({where:{id:challengeId}})).attempts,5)
  await prisma.emailChangeChallenge.update({where:{id:challengeId},data:{expiresAt:new Date(Date.now()-1000),attempts:0}})
  assert.equal((await post(s,'confirm',confirm)).status,400)
  assert.equal((await prisma.account.findUniqueOrThrow({where:{id:a.id}})).email,a.email)
})
for(const role of ['SUPER_ADMIN','PLATFORM_ADMIN','FINANCE_ADMIN','SUPPORT_ADMIN','ORGANISATION_ADMIN']) {
  it('uses the separate administrator credential and audits email changes for '+role,async()=>{
    const a=await account(role),s=await session(a.id,'PLATFORM'),next=email()
    const body={email:next,currentPassword:adminPassword}
    assert.equal((await post(s,'request',body,{csrf:false})).status,403)
    assert.equal((await post(s,'request',{...body,currentPassword:password})).status,403)
    const start=await post(s,'request',body)
    assert.equal(start.status,202,JSON.stringify(start.body))
    const confirm={challengeId:start.body.challengeId,code:readDeliveredCode(start.body.challengeId),currentPassword:adminPassword}
    assert.equal((await post(s,'confirm',confirm)).status,200)
    const audit=await prisma.auditEvent.findFirstOrThrow({where:{actorAccountId:a.id,action:'ACCOUNT_EMAIL_CHANGED'}})
    assert.equal(audit.portal,'PLATFORM')
    assert.match(audit.actorAdminId,/^ADM-[A-Z0-9]{8}$/)
    assert.equal(audit.actorAdminId,audit.targetAdminId)
  })
}
