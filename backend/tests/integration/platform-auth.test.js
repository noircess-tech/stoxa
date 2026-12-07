import { after, it } from 'node:test'
import assert from 'node:assert/strict'
import express from 'express'
import cookieParser from 'cookie-parser'
import request from 'supertest'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../src/config/database.js'
import { platformAuthRoutes } from '../../src/modules/platform/platform-auth.routes.js'
import { PM_CODES, canPlatform, PLATFORM_COOKIE } from '../../src/modules/platform/platform-access.js'
import { errorHandler } from '../../src/middleware/errorHandler.js'
import { hashPassword } from '../../src/utils/password.js'
import { hashToken } from '../../src/utils/tokens.js'
const app = express()
app.use(express.json(), cookieParser())
app.use('/api/auth/platform', platformAuthRoutes)
app.use(errorHandler)
const accounts = []
const password = 'Platform-fixture-92!'
async function fixture(role = 'SUPER_ADMIN') {
  const account = await prisma.account.create({ data: { email: `${randomUUID()}@example.com`, username: `p${randomUUID().replaceAll('-','').slice(0,20)}`,
    status: 'ACTIVE', emailVerifiedAt: new Date(), passwordHash: await hashPassword(password) } })
  accounts.push(account.id)
  const assignment = await prisma.platformRoleAssignment.create({ data: { accountId: account.id, role, activatedAt: new Date() } })
  return { account, assignment }
}
after(async () => {
  await prisma.auditEvent.deleteMany({ where: { actorAccountId: { in: accounts } } })
  await prisma.session.deleteMany({ where: { accountId: { in: accounts } } })
  await prisma.platformRoleAssignment.deleteMany({ where: { accountId: { in: accounts } } })
  await prisma.account.deleteMany({ where: { id: { in: accounts } } })
  await prisma.$disconnect()
})
it('preserves all sixteen PM codes but grants only Account and explicit Super Admin operations', () => {
  assert.equal(PM_CODES.length, 16); assert.ok(PM_CODES.includes('PM-18')); assert.ok(!PM_CODES.includes('PM-09'))
  for (const role of ['SUPER_ADMIN','PLATFORM_ADMIN','FINANCE_ADMIN','SUPPORT_ADMIN','ORGANISATION_ADMIN']) {
    assert.ok(canPlatform(role,'account:read'))
    assert.equal(canPlatform(role,'administrators:invite'), role === 'SUPER_ADMIN')
    assert.equal(canPlatform(role,'customer:read'), false)
    assert.equal(canPlatform(role,'space:create'), false)
  }
})
it('logs in by username/email, issues a distinct cookie and Admin ID, requires CSRF and rotates refresh once', async () => {
  const f = await fixture('ORGANISATION_ADMIN')
  assert.notEqual(f.assignment.adminId, f.account.publicId)
  for (const identifier of [f.account.email, f.account.username]) {
    const login = await request(app).post('/api/auth/platform/login').send({ identifier, password })
    assert.equal(login.status, 200)
    assert.equal(login.body.admin.adminId, f.assignment.adminId)
    assert.deepEqual(login.body.admin.permissions, ['PM-03'])
    const cookie = login.headers['set-cookie'][0].split(';')[0]
    assert.ok(cookie.startsWith(`${PLATFORM_COOKIE}=`))
    assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',cookie)).status, 200)
    assert.equal((await request(app).post('/api/auth/platform/logout').set('Cookie',cookie)).status,403)
    const refresh = await request(app).post('/api/auth/platform/session/refresh').set('Cookie',cookie).set('X-CSRF-Token',login.body.csrfToken)
    assert.equal(refresh.status,200)
    assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',cookie)).status,401)
    const nextCookie = refresh.headers['set-cookie'][0].split(';')[0]
    assert.equal((await request(app).post('/api/auth/platform/logout').set('Cookie',nextCookie).set('X-CSRF-Token',refresh.body.csrfToken)).status,204)
  }
})
it('rejects organisation sessions even when placed in the platform cookie, pending/revoked roles and suspended accounts', async () => {
  const f = await fixture()
  const token = randomUUID()
  await prisma.session.create({ data: { accountId: f.account.id, portal:'ORGANISATION',kind:'AUTHENTICATED',tokenHash:hashToken(token),expiresAt:new Date(Date.now()+60000) } })
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',`${PLATFORM_COOKIE}=${token}`)).status,401)
  await prisma.platformRoleAssignment.update({ where:{accountId:f.account.id},data:{suspendedAt:new Date()} })
  assert.equal((await request(app).post('/api/auth/platform/login').send({identifier:f.account.email,password})).status,403)
  await prisma.platformRoleAssignment.update({ where:{accountId:f.account.id},data:{suspendedAt:null} })
  const login = await request(app).post('/api/auth/platform/login').send({identifier:f.account.email,password})
  const cookie = login.headers['set-cookie'][0].split(';')[0]
  await prisma.account.update({where:{id:f.account.id},data:{status:'SUSPENDED'}})
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie',cookie)).status,401)
})
