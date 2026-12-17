import { it, after, before } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { env } from '../../src/config/env.js'
import { hashPassword } from '../../src/utils/password.js'
import { generateOpaqueToken, hashToken } from '../../src/utils/tokens.js'
import { inviteAdministrator, verifyChallenge, completeChallenge, startRecovery } from '../../src/modules/platform/platform.service.js'
const ids=[],orgs=[],mails=[]
const saved={fetch:globalThis.fetch,key:env.resendApiKey,from:env.resendFrom}
const customerPassword='Customer-before-72!',platformPassword='Separate-platform-83!'
before(()=>{env.resendApiKey='mock-no-outbound';env.resendFrom='test@example.com';globalThis.fetch=async(_u,o)=>{mails.push(JSON.parse(o.body));return{ok:true}}})
after(async()=>{
 globalThis.fetch=saved.fetch;env.resendApiKey=saved.key;env.resendFrom=saved.from
 await prisma.auditEvent.deleteMany({where:{actorAccountId:{in:ids}}})
 await prisma.session.deleteMany({where:{accountId:{in:ids}}})
 await prisma.platformChallenge.deleteMany({where:{accountId:{in:ids}}})
 await prisma.authChallenge.deleteMany({where:{accountId:{in:ids}}})
 await prisma.platformRoleAssignment.deleteMany({where:{accountId:{in:ids}}})
 await prisma.organisation.deleteMany({where:{id:{in:orgs}}})
 await prisma.account.deleteMany({where:{id:{in:ids}}});await prisma.$disconnect()
})
async function customer(patch={}){
 const a=await prisma.account.create({data:{email:`linked-${randomUUID()}@example.test`,username:`u${randomUUID().replaceAll('-','').slice(0,20)}`,firstName:'Existing',lastName:'Customer',phoneNumber:'+254700000000',status:'ACTIVE',emailVerifiedAt:new Date(),passwordHash:await hashPassword(customerPassword),...patch}});ids.push(a.id);return a
}
function mail(){const text=mails.at(-1).text;return{token:new URL(text.match(/https?:\/\/[^\s]+/)[0]).searchParams.get('token'),code:text.match(/code is (\d{6})/)[1]}}
let owner
it('bootstraps an existing verified customer by invitation only, preserves all customer state and requires OTP, acceptance and current password',async()=>{
 const a=await customer()
 const org=await prisma.organisation.create({data:{name:'Retained customer organisation'}});orgs.push(org.id)
 const membership=await prisma.organisationMembership.create({data:{organisationId:org.id,accountId:a.id,role:'OWNER',status:'ACTIVE'}})
 await prisma.onboardingProgress.create({data:{organisationId:org.id,nextStep:'CHOOSE_PLAN'}})
 const customerToken=generateOpaqueToken()
 await prisma.session.create({data:{accountId:a.id,portal:'ORGANISATION',kind:'AUTHENTICATED',tokenHash:hashToken(customerToken),expiresAt:new Date(Date.now()+600000)}})
 const results=await Promise.allSettled([inviteAdministrator(null,a.email,'SUPER_ADMIN',true),inviteAdministrator(null,a.email,'SUPER_ADMIN',true)])
 assert.equal(results.filter(r=>r.status==='fulfilled').length,1)
 assert.equal(mails.length,1)
 owner=await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}})
 assert.equal(owner.activatedAt,null);assert.equal(owner.customerAccessPreserved,true)
 assert.deepEqual(await prisma.account.findUnique({where:{id:a.id}}),a)
 assert.equal((await request(app).get('/api/auth/organisation/session').set('Authorization',`Bearer ${customerToken}`)).status,200)
 assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:a.email,password:customerPassword})).status,401)
 const {token,code}=mail()
 const verified=await verifyChallenge(token,code,'INVITATION')
 assert.equal(verified.invitation.existingAccount,true)
 await assert.rejects(completeChallenge(verified.setupToken,platformPassword,'INVITATION',{}),/accept/)
 await assert.rejects(completeChallenge(verified.setupToken,platformPassword,'INVITATION',{acceptPlatformRole:true,currentPassword:'wrong'}),/incorrect/)
 assert.equal((await completeChallenge(verified.setupToken,platformPassword,'INVITATION',{acceptPlatformRole:true,currentPassword:customerPassword})).status,'ACTIVE')
 await assert.rejects(completeChallenge(verified.setupToken,platformPassword,'INVITATION',{acceptPlatformRole:true,currentPassword:customerPassword}),/expired/)
 assert.deepEqual(await prisma.account.findUnique({where:{id:a.id}}),a)
 assert.deepEqual(await prisma.organisationMembership.findUnique({where:{id:membership.id}}),membership)
 assert.equal((await request(app).get('/api/auth/organisation/session').set('Authorization',`Bearer ${customerToken}`)).status,200)
 const login=await request(app).post('/api/auth/platform/login').send({identifier:a.email,password:platformPassword})
 assert.equal(login.status,200)
 assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:a.email,password:customerPassword})).status,401)
 assert.equal((await request(app).post('/api/auth/organisation/login').send({email:a.email,password:customerPassword})).status,200)
 const initialAdmin=await request(app).post('/api/auth/organisation/login').send({email:a.email,password:platformPassword})
 assert.equal(initialAdmin.status,409)
 assert.equal(initialAdmin.body.code,'ADMIN_CONFIRMATION_REQUIRED')
 assert.equal(initialAdmin.headers['set-cookie'],undefined)
 assert.equal((await request(app).post('/api/auth/organisation/login').send({email:a.email,password:customerPassword,signInAsAdmin:true})).status,401)
 const confirmedAdmin=await request(app).post('/api/auth/organisation/login').send({email:a.email,password:platformPassword,signInAsAdmin:true})
 assert.equal(confirmedAdmin.status,200)
 assert.equal(confirmedAdmin.body.accessMode,'ADMIN_PREVIEW')
 owner=await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}})
 owner.account=a
})
it('lists only the signed-in customer’s memberships and marks selectable workspaces',async()=>{
 const a=await customer(),other=await customer()
 const active=await prisma.organisation.create({data:{name:'Active member workspace'}})
 const pending=await prisma.organisation.create({data:{name:'Pending member workspace'}})
 const unrelated=await prisma.organisation.create({data:{name:'Separate customer workspace'}})
 orgs.push(active.id,pending.id,unrelated.id)
 await prisma.onboardingProgress.create({data:{organisationId:active.id,nextStep:'COMPLETE'}})
 await prisma.organisationMembership.createMany({data:[
  {organisationId:active.id,accountId:a.id,role:'OWNER',status:'ACTIVE'},
  {organisationId:pending.id,accountId:a.id,role:'STAFF',status:'PENDING'},
  {organisationId:unrelated.id,accountId:other.id,role:'OWNER',status:'ACTIVE'},
 ]})
 const token=generateOpaqueToken(),setupToken=generateOpaqueToken()
 await prisma.session.createMany({data:[
  {accountId:a.id,portal:'ORGANISATION',kind:'AUTHENTICATED',tokenHash:hashToken(token),expiresAt:new Date(Date.now()+600000)},
  {accountId:a.id,portal:'ORGANISATION',kind:'SETUP',tokenHash:hashToken(setupToken),expiresAt:new Date(Date.now()+600000)},
 ]})
 const path='/api/auth/organisation/memberships'
 assert.equal((await request(app).get(path)).status,401)
 assert.equal((await request(app).get(path).set('Authorization',`Bearer ${setupToken}`)).status,403)
 const result=await request(app).get(path).set('Authorization',`Bearer ${token}`)
 assert.equal(result.status,200)
 assert.equal(result.headers['cache-control'],'no-store')
 assert.equal(result.body.memberships.length,2)
 const returned=new Map(result.body.memberships.map(entry=>[entry.organisation.id,entry]))
 assert.equal(returned.get(active.id).workspaceAvailable,true)
 assert.equal(returned.get(active.id).role,'OWNER')
 assert.equal(returned.get(pending.id).workspaceAvailable,false)
 assert.equal(returned.get(pending.id).status,'PENDING')
 assert.equal(returned.has(unrelated.id),false)
})
it('platform password recovery does not change customer password or revoke customer sessions',async()=>{
 const a=owner.account
 const before=await prisma.account.findUnique({where:{id:a.id}})
 const reset=await startRecovery(a.email)
 const code=mails.at(-1).text.match(/code is (\d{6})/)[1]
 const grant=await verifyChallenge(reset.challengeId,code,'RECOVERY')
 await completeChallenge(grant.resetToken,'Recovered-platform-94!','RECOVERY')
 assert.deepEqual(await prisma.account.findUnique({where:{id:a.id}}),before)
 assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:a.email,password:'Recovered-platform-94!'})).status,200)
 assert.equal((await request(app).post('/api/auth/organisation/login').send({email:a.email,password:customerPassword})).status,200)
 const {findAccountIdByEmail,completeReset}=await import('../../src/modules/password-recovery/recovery.repository.js')
 assert.equal((await findAccountIdByEmail(a.email)).id,a.id)
 const platformHash=(await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}})).passwordHash
 await completeReset(a.id,await hashPassword('Customer-reset-58!'))
 assert.equal((await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}})).passwordHash,platformHash)
 assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:a.email,password:'Recovered-platform-94!'})).status,200)
})
it('refuses suspended or unverified existing identities and never links by caller-supplied flags',async()=>{
 for(const patch of [{status:'SUSPENDED'},{emailVerifiedAt:null},{passwordHash:null}]){
 const a=await customer(patch)
 await assert.rejects(inviteAdministrator(owner,a.email,'SUPPORT_ADMIN'),/cannot accept/)
 assert.equal(await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}}),null)
 }
})
it('limits existing-password guesses on a verified linked invitation grant to five',async()=>{
 const a=await customer()
 await inviteAdministrator(owner,a.email,'SUPPORT_ADMIN')
 const {token,code}=mail(),grant=await verifyChallenge(token,code,'INVITATION')
 for(let i=0;i<5;i++)await assert.rejects(completeChallenge(grant.setupToken,platformPassword,'INVITATION',{acceptPlatformRole:true,currentPassword:'wrong'}),/incorrect/)
 await assert.rejects(completeChallenge(grant.setupToken,platformPassword,'INVITATION',{acceptPlatformRole:true,currentPassword:customerPassword}),/expired/)
 assert.equal((await prisma.platformRoleAssignment.findUnique({where:{accountId:a.id}})).activatedAt,null)
 assert.equal((await prisma.account.findUnique({where:{id:a.id}})).passwordHash,a.passwordHash)
})
