import { it, after, before } from 'node:test'
import assert from 'node:assert/strict'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../src/config/database.js'
import { env } from '../../src/config/env.js'
import { app } from '../../src/app.js'
import { generateOpaqueToken, hashToken } from '../../src/utils/tokens.js'
import { hashPassword } from '../../src/utils/password.js'
import { csrfTokenFor } from '../../src/middleware/csrf.js'
import { inviteAdministrator, verifyChallenge, completeChallenge, startRecovery, resendInvitation } from '../../src/modules/platform/platform.service.js'
import { modifyAdministrator } from '../../src/modules/platform/platform.routes.js'
import { PLATFORM_COOKIE } from '../../src/modules/platform/platform-access.js'
const emails = [], ids = [], originalFetch = globalThis.fetch
const originalKey = env.resendApiKey, originalFrom = env.resendFrom
const password = 'Platform-example-52!'
before(() => {
  env.resendApiKey='local-mocked-email-credential'; env.resendFrom='admin@example.com'
  globalThis.fetch=async (_url,options) => { emails.push(JSON.parse(options.body)); return {ok:true} }
})
after(async () => {
  globalThis.fetch=originalFetch; env.resendApiKey=originalKey; env.resendFrom=originalFrom
  const invited = await prisma.account.findMany({where:{email:{startsWith:'platform-suite-'}},select:{id:true}})
  ids.push(...invited.map(r=>r.id))
  await prisma.auditEvent.deleteMany({where:{actorAccountId:{in:ids}}})
  await prisma.session.deleteMany({where:{accountId:{in:ids}}})
  await prisma.platformChallenge.deleteMany({where:{OR:[{accountId:{in:ids}},{email:''}]}})
  await prisma.platformRoleAssignment.deleteMany({where:{accountId:{in:ids}}})
  await prisma.account.deleteMany({where:{id:{in:ids}}})
  await prisma.$disconnect()
})
async function actor(role='SUPER_ADMIN') {
  const a=await prisma.account.create({data:{email:`platform-suite-${randomUUID()}@example.com`,username:`p${randomUUID().replaceAll('-','').slice(0,20)}`,status:'ACTIVE',emailVerifiedAt:new Date(),passwordHash:await hashPassword(password)}}); ids.push(a.id)
  const assignment=await prisma.platformRoleAssignment.create({data:{accountId:a.id,role,activatedAt:new Date()}})
  const token=generateOpaqueToken()
  await prisma.session.create({data:{accountId:a.id,tokenHash:hashToken(token),portal:'PLATFORM',kind:'AUTHENTICATED',expiresAt:new Date(Date.now()+600000)}})
  return {...assignment,account:a,cookie:`${PLATFORM_COOKIE}=${token}`,csrf:csrfTokenFor(token),token}
}
function latestMail() {
  const text=emails.at(-1).text
  return {token:new URL(text.match(/https?:\/\/[^\s]+/)[0]).searchParams.get('token'),code:text.match(/code is (\d{6})/)[1]}
}
const profile={username:'',firstName:'Platform',lastName:'Admin',phoneNumber:'+254700000000',jobTitle:'Operations'}
it('requires configured mail, issues no public registration, binds OTP to role/email and consumes activation exactly once',async()=>{
  const owner=await actor()
  env.resendApiKey=''
  await assert.rejects(inviteAdministrator(owner,`platform-suite-${randomUUID()}@example.com`,'SUPPORT_ADMIN'),/configured/)
  env.resendApiKey='local-mocked-email-credential'
  const email=`platform-suite-${randomUUID()}@example.com`
  const invitation=await inviteAdministrator(owner,email,'SUPPORT_ADMIN')
  assert.equal(invitation.status,'INVITED'); assert.ok(invitation.adminId)
  const {token,code}=latestMail()
  assert.equal((await request(app).get(`/api/auth/platform/invitations/validate?token=${token}`)).body.invitation.adminId,invitation.adminId)
  await assert.rejects(verifyChallenge(token,'000000'===code?'111111':'000000','INVITATION'),/invalid/)
  const verified=await verifyChallenge(token,code,'INVITATION')
  await assert.rejects(verifyChallenge(token,code,'INVITATION'),/expired/)
  const p={...profile,username:`p${randomUUID().replaceAll('-','').slice(0,20)}`}
  assert.equal((await completeChallenge(verified.setupToken,password,'INVITATION',p)).status,'ACTIVE')
  await assert.rejects(completeChallenge(verified.setupToken,password,'INVITATION',p),/expired/)
  const login=await request(app).post('/api/auth/platform/login').send({identifier:email,password})
  assert.equal(login.status,200)
  assert.equal(login.body.admin.adminId,invitation.adminId)
  assert.equal((await request(app).post('/api/auth/platform/register').send({email})).status,404)
})
it('revokes old OTP on resend, blocks rapid resends, expiry and role tampering',async()=>{
  const owner=await actor()
  const row=await inviteAdministrator(owner,`platform-suite-${randomUUID()}@example.com`,'FINANCE_ADMIN')
  const old=latestMail()
  await assert.rejects(resendInvitation(old.token),/Wait/)
  await prisma.platformChallenge.updateMany({where:{tokenHash:hashToken(old.token)},data:{sentAt:new Date(Date.now()-61000)}})
  await resendInvitation(old.token)
  const replacement=latestMail()
  assert.equal(replacement.token,old.token)
  const challenge=await prisma.platformChallenge.findUnique({where:{tokenHash:hashToken(old.token)}})
  assert.equal(challenge.attempts,0)
  await prisma.platformChallenge.update({where:{id:challenge.id},data:{expiresAt:new Date(Date.now()-1)}})
  await assert.rejects(verifyChallenge(old.token,replacement.code,'INVITATION'),/expired/)
  await prisma.platformChallenge.update({where:{id:challenge.id},data:{expiresAt:new Date(Date.now()+60000)}})
  await prisma.platformRoleAssignment.update({where:{adminId:row.adminId},data:{role:'SUPPORT_ADMIN'}})
  await assert.rejects(verifyChallenge(old.token,replacement.code,'INVITATION'),/expired/)
})
it('returns generic recovery envelopes, rejects OTP reuse and resets only the bound admin then revokes sessions',async()=>{
  const a=await actor('SUPPORT_ADMIN')
  const unknown=await startRecovery(`unknown-${randomUUID()}`)
  const known=await startRecovery(a.account.username)
  assert.equal(typeof unknown.challengeId,'string'); assert.equal(typeof known.challengeId,'string')
  const code=emails.at(-1).text.match(/code is (\d{6})/)[1]
  const grant=await verifyChallenge(known.challengeId,code,'RECOVERY')
  await assert.rejects(verifyChallenge(known.challengeId,code,'RECOVERY'),/expired/)
  await completeChallenge(grant.resetToken,'New-platform-53!','RECOVERY')
  await assert.rejects(completeChallenge(grant.resetToken,password,'RECOVERY'),/expired/)
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',a.cookie)).status,401)
  assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:a.account.email,password:'New-platform-53!'})).status,200)
})
it('enforces profile CSRF, username conflicts, protected photos and password verification',async()=>{
  const a=await actor('PLATFORM_ADMIN'), other=await actor('FINANCE_ADMIN')
  assert.equal((await request(app).get('/api/platform/account').set('Cookie',a.cookie)).body.account.adminId,a.adminId)
  assert.equal((await request(app).post('/api/platform/account/profile').set('Cookie',a.cookie).send({...profile,username:a.account.username})).status,403)
  const conflict=await request(app).post('/api/platform/account/profile').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).send({...profile,username:other.account.username})
  assert.equal(conflict.status,409)
  const saved=await request(app).post('/api/platform/account/profile').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).send({...profile,username:a.account.username})
  assert.equal(saved.status,200)
  const bad=await request(app).post('/api/platform/account/profile-photo').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).attach('photo',Buffer.from('<svg/>'),{filename:'evil.png',contentType:'image/png'})
  assert.equal(bad.status,400)
  const {default:sharp}=await import('sharp')
  const photo=await sharp({create:{width:10,height:10,channels:3,background:'#ffffff'}}).png().toBuffer()
  const uploaded=await request(app).post('/api/platform/account/profile-photo').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).attach('photo',photo,{filename:'photo.png',contentType:'image/png'})
  assert.equal(uploaded.status,200)
  assert.equal((await request(app).get('/api/platform/account/profile-photo').set('Cookie',a.cookie)).headers['content-type'],'image/webp')
  const removePath = '/api/platform/account/profile-photo/remove'
  assert.equal((await request(app).post(removePath).set('Cookie',a.cookie).send({})).status,403)
  assert.equal((await request(app).post(removePath).set('Cookie',other.cookie).set('X-CSRF-Token',other.csrf).send({})).status,200)
  assert.equal((await request(app).get('/api/platform/account/profile-photo').set('Cookie',a.cookie)).status,200)
  const removed=await request(app).post(removePath).set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).send({})
  assert.equal(removed.status,200)
  assert.equal(removed.body.account.profilePhotoUrl,null)
  assert.equal((await request(app).get('/api/platform/account/profile-photo').set('Cookie',a.cookie)).status,404)
  assert.equal((await request(app).get('/api/platform/administrators').set('Cookie',a.cookie)).status,403)
  assert.equal((await request(app).post('/api/platform/account/password').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).send({currentPassword:'wrong',password:'New-platform-53!'})).status,403)
  assert.equal((await request(app).post('/api/platform/account/password').set('Cookie',a.cookie).set('X-CSRF-Token',a.csrf).send({currentPassword:password,password:'New-platform-53!'})).status,204)
})
it('denies platform bearer tokens on organisation routes and Super Admin self changes; protects the last Super Admin under concurrency',async()=>{
  const a=await actor(),b=await actor()
  assert.equal((await request(app).get('/api/auth/organisation/session').set('Authorization',`Bearer ${a.token}`)).status,401)
  await assert.rejects(modifyAdministrator(a,a.adminId,{role:'SUPPORT_ADMIN'}),/own/)
  // Other test admins are deactivated so precisely these two remain active.
  await prisma.platformRoleAssignment.updateMany({where:{role:'SUPER_ADMIN',accountId:{notIn:[a.accountId,b.accountId]}},data:{revokedAt:new Date()}})
  const results=await Promise.allSettled([modifyAdministrator(a,b.adminId,{action:'SUSPEND',reason:'Concurrent test'}),modifyAdministrator(b,a.adminId,{action:'SUSPEND',reason:'Concurrent test'})])
  assert.equal(results.filter(r=>r.status==='fulfilled').length,1, JSON.stringify(results.map(r => r.reason?.message ?? r.status)))
  assert.equal(await prisma.platformRoleAssignment.count({where:{role:'SUPER_ADMIN',activatedAt:{not:null},suspendedAt:null,revokedAt:null}}),1)
  const active=await prisma.platformRoleAssignment.findFirst({where:{role:'SUPER_ADMIN',suspendedAt:null,revokedAt:null}})
  const suspended=active.accountId===a.accountId?b:a
  // The suspended actor cannot demote the remaining Super Admin.
  await assert.rejects(modifyAdministrator(suspended,active.adminId,{role:'SUPPORT_ADMIN'}))
})

it('does not issue organisation login or organisation recovery challenges for platform identities',async()=>{
  const a=await actor('SUPPORT_ADMIN')
  const {findAccountForSignIn}=await import('../../src/modules/authentication/auth.repository.js')
  const {signIn}=await import('../../src/modules/authentication/auth.service.js')
  const {findAccountIdByEmail}=await import('../../src/modules/password-recovery/recovery.repository.js')
  await assert.rejects(signIn({password},await findAccountForSignIn({email:a.account.email})),/Check your/)
  assert.equal(await findAccountIdByEmail(a.account.email),null)
})

it('locks invitation OTP after five guesses and rejects a non-Super Admin invitation at the API',async()=>{
  const owner=await actor(), support=await actor('SUPPORT_ADMIN')
  await inviteAdministrator(owner,`platform-suite-${randomUUID()}@example.com`,'ORGANISATION_ADMIN')
  const mail=latestMail(),wrong=mail.code==='000000'?'111111':'000000'
  for(let i=0;i<5;i++) await assert.rejects(verifyChallenge(mail.token,wrong,'INVITATION'),/invalid/)
  await assert.rejects(verifyChallenge(mail.token,mail.code,'INVITATION'),/expired/)
  assert.equal((await request(app).post('/api/platform/administrators').set('Cookie',support.cookie).set('X-CSRF-Token',support.csrf).send({email:`platform-suite-${randomUUID()}@example.com`,role:'SUPER_ADMIN'})).status,403)
  await assert.rejects(inviteAdministrator(null,`platform-suite-${randomUUID()}@example.com`,'SUPER_ADMIN',true),/already/)
})
it('validates directory role/lifecycle operations and records target IDs and reasons',async()=>{
  const owner=await actor(), support=await actor('SUPPORT_ADMIN')
  const update=await request(app).post(`/api/platform/administrators/${support.adminId}/role`).set('Cookie',owner.cookie).set('X-CSRF-Token',owner.csrf).send({role:'FINANCE_ADMIN'})
  assert.equal(update.status,200);assert.equal(update.body.administrator.role,'FINANCE_ADMIN')
  const suspend=await request(app).post(`/api/platform/administrators/${support.adminId}/lifecycle`).set('Cookie',owner.cookie).set('X-CSRF-Token',owner.csrf).send({action:'SUSPEND',reason:'Approved review'})
  assert.equal(suspend.status,200);assert.equal(suspend.body.administrator.status,'SUSPENDED')
  const audit=await prisma.auditEvent.findFirst({where:{actorAdminId:owner.adminId,targetAdminId:support.adminId,action:'PLATFORM_ADMIN_SUSPEND'}})
  assert.equal(audit.details.reason,'Approved review')
  const reactivate=await modifyAdministrator(owner,support.adminId,{action:'REACTIVATE',reason:'Review completed'})
  assert.equal(reactivate.status,'ACTIVE')
  const deactivate=await modifyAdministrator(owner,support.adminId,{action:'DEACTIVATE',reason:'Access removed'})
  assert.equal(deactivate.status,'DEACTIVATED')
  await assert.rejects(modifyAdministrator(owner,support.adminId,{action:'REACTIVATE',reason:'Not allowed'}),/not valid/)
})
it('maps both known and unknown recovery requests to 202 when a configured email provider fails',async()=>{
  const a=await actor('SUPPORT_ADMIN'),savedFetch=globalThis.fetch
  globalThis.fetch=async()=>({ok:false})
  try{
    for(const identifier of [a.account.email,`unknown-${randomUUID()}`]){
      const response=await request(app).post('/api/auth/platform/password-reset/request').send({identifier})
      assert.equal(response.status,202);assert.equal(typeof response.body.challengeId,'string')
    }
  }finally{globalThis.fetch=savedFetch}
})
