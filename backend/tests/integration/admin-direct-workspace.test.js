import { after, it } from 'node:test'
import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { app } from '../../src/app.js'
import { prisma } from '../../src/config/database.js'
import { hashPassword } from '../../src/utils/password.js'
import { csrfTokenFor } from '../../src/middleware/csrf.js'
import {  ORGANISATION_WORKSPACE_BYPASS } from '../../src/modules/platform/platform-access.js'
import {
  SANDBOX_APPLICATION_IDS,
  SANDBOX_MODULE_CODES,
  SANDBOX_SYSTEM_KEY,
  ensureSandboxOrganisation,
} from '../../src/modules/organisations/sandbox.service.js'

const createdAccountIds = []
const createdOrgIds = []
const password = 'Stoxa-Admin-Pass-94!'

after(async () => {
  if (createdAccountIds.length) {
    await prisma.auditEvent.deleteMany({ where: { actorAccountId: { in: createdAccountIds } } })
    await prisma.session.deleteMany({ where: { accountId: { in: createdAccountIds } } })
    await prisma.platformChallenge.deleteMany({ where: { accountId: { in: createdAccountIds } } })
    await prisma.authChallenge.deleteMany({ where: { accountId: { in: createdAccountIds } } })
    await prisma.organisationMembership.deleteMany({ where: { accountId: { in: createdAccountIds } } })
    await prisma.platformRoleAssignment.deleteMany({ where: { accountId: { in: createdAccountIds } } })
    await prisma.account.deleteMany({ where: { id: { in: createdAccountIds } } })
  }
  if (createdOrgIds.length) {
    await prisma.onboardingProgress.deleteMany({ where: { organisationId: { in: createdOrgIds } } })
    await prisma.organisation.deleteMany({ where: { id: { in: createdOrgIds } } })
  }
  await prisma.$disconnect()
})

async function createPlatformAdmin({
  role = 'SUPER_ADMIN',
  activatedAt = new Date(),
  suspendedAt = null,
  revokedAt = null,
  accountStatus = 'ACTIVE',
  platformPasswordHash = null,
  grantedPermissions = [],
  revokedPermissions = [],
} = {}) {
  const email = `admin-direct-${randomUUID()}@example.test`
  const username = `adm${randomUUID().replaceAll('-', '').slice(0, 18)}`
  const account = await prisma.account.create({
    data: {
      email,
      username,
      firstName: 'Amani',
      lastName: 'Mwangi',
      phoneNumber: '+254700000111',
      status: accountStatus,
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(password),
    },
  })
  createdAccountIds.push(account.id)
  const assignment = await prisma.platformRoleAssignment.create({
    data: {
      accountId: account.id,
      role,
      activatedAt,
      suspendedAt,
      revokedAt,
      passwordHash: platformPasswordHash,
      grantedPermissions,
      revokedPermissions,
    },
  })
  return { account, assignment }
}

async function createCustomerWithOrg({ completeOnboarding = true } = {}) {
  const email = `customer-${randomUUID()}@example.test`
  const username = `usr${randomUUID().replaceAll('-', '').slice(0, 18)}`
  const account = await prisma.account.create({
    data: {
      email,
      username,
      firstName: 'Wanjiku',
      lastName: 'Njoroge',
      phoneNumber: '+254700000222',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(password),
    },
  })
  createdAccountIds.push(account.id)
  const org = await prisma.organisation.create({
    data: { name: `Customer Org ${randomUUID().slice(0, 8)}`, type: 'RETAIL', defaultCurrency: 'KES' },
  })
  createdOrgIds.push(org.id)
  await prisma.organisationMembership.create({
    data: { organisationId: org.id, accountId: account.id, role: 'OWNER', status: 'ACTIVE' },
  })
  await prisma.onboardingProgress.create({
    data: {
      organisationId: org.id,
      nextStep: completeOnboarding ? 'COMPLETE' : 'CHOOSE_PLAN',
      completedAt: completeOnboarding ? new Date() : null,
    },
  })
  return { account, org }
}

function cookiePair(setCookieHeaders = []) {
  return setCookieHeaders.map(header => header.split(';')[0]).join('; ')
}

it('1, 2, 10, 11, 16: Superadmin signs in via Organisation Portal directly to idempotent STOXA Sandbox without onboarding or fake billing records', async () => {
  const { account, assignment } = await createPlatformAdmin({ role: 'SUPER_ADMIN' })

  // Concurrent provisioning never creates duplicate sandbox rows.
  const provisioned = await Promise.all([
    ensureSandboxOrganisation(),
    ensureSandboxOrganisation(),
    ensureSandboxOrganisation(),
  ])
  assert.equal(new Set(provisioned.map(org => org.id)).size, 1)

  const initial = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.username, password })
  assert.equal(initial.status, 409)
  assert.equal(initial.body.code, 'ADMIN_CONFIRMATION_REQUIRED')
  assert.equal(initial.headers['set-cookie'], undefined)
  assert.equal(await prisma.session.count({ where: { accountId: account.id } }), 0)
  const wrongPassword = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.username, password: 'incorrect-password' })
  assert.equal(wrongPassword.status, 401)

  const login = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.username, password, signInAsAdmin: true })

  assert.equal(login.status, 200)
  assert.equal(login.body.authenticated, true)
  assert.equal(login.body.accessMode, 'ADMIN_PREVIEW')
  assert.equal(login.body.onboardingRequired, false)
  assert.equal(login.body.organisationRequired, false)
  assert.equal(login.body.subscriptionRequired, false)
  assert.equal(login.body.redirectTo, '/workspace')
  assert.equal(login.body.administrator.role, 'SUPER_ADMIN')
  assert.equal(login.body.administrator.adminId, assignment.adminId)
  assert.deepEqual(login.body.administrator.permissions, [ORGANISATION_WORKSPACE_BYPASS])
  assert.equal(login.body.organisation.name, 'STOXA Sandbox')
  assert.equal(login.body.organisation.type, 'INTERNAL')
  assert.equal(login.body.organisation.environment, 'SANDBOX')
  assert.equal(login.body.organisation.isInternal, true)
  assert.equal(login.body.organisation.billingExempt, true)
  assert.equal(login.body.organisation.subscriptionExempt, true)

  const sandboxId = login.body.organisation.id
  assert.equal(sandboxId, provisioned[0].id)
  assert.equal(await prisma.organisation.count({ where: { systemKey: SANDBOX_SYSTEM_KEY } }), 1)

  // No fake onboarding, subscription, payment, or membership rows created.
  assert.equal(await prisma.onboardingProgress.findUnique({ where: { organisationId: sandboxId } }), null)
  assert.equal(await prisma.subscription.findUnique({ where: { organisationId: sandboxId } }), null)
  assert.equal(await prisma.organisationMembership.count({ where: { organisationId: sandboxId } }), 0)

  const cookie = cookiePair(login.headers['set-cookie'])
  const csrf = login.body.csrfToken

  // Sandbox workspace, onboarding, and subscription endpoints return exempt sandbox state.
  const workspace = await request(app)
    .get(`/api/organisations/${sandboxId}/workspace`)
    .set('Cookie', cookie)
  assert.equal(workspace.status, 200)
  assert.equal(workspace.body.accessMode, 'ADMIN_PREVIEW')
  assert.equal(workspace.body.organisation.name, 'STOXA Sandbox')
  assert.equal(workspace.body.subscription.status, 'EXEMPT')
  assert.equal(workspace.body.subscription.billingExempt, true)
  assert.equal(workspace.body.subscription.subscriptionExempt, true)
  assert.deepEqual(workspace.body.entitlements.moduleCodes, SANDBOX_MODULE_CODES)
  assert.deepEqual(workspace.body.entitlements.applicationIds, SANDBOX_APPLICATION_IDS)

  const onboarding = await request(app)
    .get(`/api/organisations/${sandboxId}/onboarding`)
    .set('Cookie', cookie)
  assert.equal(onboarding.status, 200)
  assert.equal(onboarding.body.nextStep, 'COMPLETE')
  assert.equal(onboarding.body.onboardingRequired, false)
  assert.equal(onboarding.body.bypass, true)

  const sub = await request(app)
    .get(`/api/organisations/${sandboxId}/subscription`)
    .set('Cookie', cookie)
  assert.equal(sub.status, 200)
  assert.equal(sub.body.subscription.billingExempt, true)
  assert.equal(sub.body.subscription.subscriptionExempt, true)

  // Billing / checkout endpoints remain blocked on the internal sandbox.
  assert.equal((await request(app).get(`/api/organisations/${sandboxId}/subscription/trial`).set('Cookie', cookie)).status, 403)
  assert.equal((await request(app).get(`/api/organisations/${sandboxId}/payments/quote`).set('Cookie', cookie)).status, 403)
  assert.equal((await request(app).post(`/api/organisations/${sandboxId}/subscription`)
    .set('Cookie', cookie).set('X-CSRF-Token', csrf).send({ planCode: 'STARTER', billingCycle: 'MONTHLY' })).status, 403)

  // Audit logs recorded without passwords or tokens.
  const audits = await prisma.auditEvent.findMany({
    where: { actorAccountId: account.id, portal: 'ORGANISATION' },
    orderBy: { createdAt: 'asc' },
  })
  const actions = audits.map(event => event.action)
  assert.ok(actions.includes('ADMIN_ORGANISATION_SIGN_IN'))
  assert.ok(actions.includes('ADMIN_ONBOARDING_BYPASSED'))
  assert.ok(actions.includes('ADMIN_SANDBOX_WORKSPACE_ACCESSED'))
  assert.doesNotMatch(JSON.stringify(audits), new RegExp(password))
})

it('15: Superadmin can sign in to both Admin Portal and Organisation Portal with the same credentials, including after Admin password change', async () => {
  const newPassword = 'Updated-Admin-Pass-42!'
  const { account } = await createPlatformAdmin({ role: 'SUPER_ADMIN', platformPasswordHash: await hashPassword(newPassword) })

  const platformLogin = await request(app)
    .post('/api/auth/platform/login')
    .send({ identifier: account.email, password: newPassword })
  assert.equal(platformLogin.status, 200)
  assert.ok(platformLogin.body.admin.permissions.includes(ORGANISATION_WORKSPACE_BYPASS))
  const platformCookie = cookiePair(platformLogin.headers['set-cookie'])

  const orgLogin = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.email, password: newPassword, signInAsAdmin: true })
  assert.equal(orgLogin.status, 200)
  assert.equal(orgLogin.body.accessMode, 'ADMIN_PREVIEW')
  const orgCookie = cookiePair(orgLogin.headers['set-cookie'])

  // Portal session scopes remain strictly isolated.
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie', orgCookie)).status, 401)
  assert.equal((await request(app).get('/api/auth/organisation/session').set('Cookie', platformCookie)).status, 401)
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie', platformCookie)).status, 200)
})

it('3, 9: enforces ORGANISATION_WORKSPACE_BYPASS defaults, configurability, and immediate revocation', async () => {
  const superAdmin = await createPlatformAdmin({ role: 'SUPER_ADMIN' })
  const financeAdmin = await createPlatformAdmin({ role: 'FINANCE_ADMIN' })
  const supportAdmin = await createPlatformAdmin({ role: 'SUPPORT_ADMIN' })
  const platformAdmin = await createPlatformAdmin({ role: 'PLATFORM_ADMIN' })
  const orgAdmin = await createPlatformAdmin({ role: 'ORGANISATION_ADMIN' })

  // Denied by default for Finance, Support, Platform, and Organisation Admin.
  for (const candidate of [financeAdmin, supportAdmin, platformAdmin, orgAdmin]) {
    const res = await request(app)
      .post('/api/auth/organisation/login')
      .send({ username: candidate.account.username, password })
    assert.equal(res.status, 401)
  }

  // Super Admin signs into Admin Portal and configures ORGANISATION_WORKSPACE_BYPASS on Support Admin.
  const superPlatformLogin = await request(app)
    .post('/api/auth/platform/login')
    .send({ identifier: superAdmin.account.email, password })
  assert.equal(superPlatformLogin.status, 200)
  const superPlatformCookie = cookiePair(superPlatformLogin.headers['set-cookie'])
  const superCsrf = superPlatformLogin.body.csrfToken

  const grantRes = await request(app)
    .post(`/api/platform/administrators/${supportAdmin.assignment.adminId}/permissions`)
    .set('Cookie', superPlatformCookie)
    .set('X-CSRF-Token', superCsrf)
    .send({ permission: ORGANISATION_WORKSPACE_BYPASS, enabled: true })
  assert.equal(grantRes.status, 200)
  assert.equal(grantRes.body.administrator.workspaceBypassEnabled, true)

  // Granted Support Admin can now sign directly into STOXA Sandbox.
  const supportOrgLogin = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: supportAdmin.account.email, password, signInAsAdmin: true })
  assert.equal(supportOrgLogin.status, 200)
  assert.equal(supportOrgLogin.body.accessMode, 'ADMIN_PREVIEW')
  assert.equal(supportOrgLogin.body.administrator.role, 'SUPPORT_ADMIN')
  const supportCookie = cookiePair(supportOrgLogin.headers['set-cookie'])

  // Revoking bypass permission immediately invalidates their active ADMIN_PREVIEW session.
  const revokeRes = await request(app)
    .post(`/api/platform/administrators/${supportAdmin.assignment.adminId}/permissions`)
    .set('Cookie', superPlatformCookie)
    .set('X-CSRF-Token', superCsrf)
    .send({ permission: ORGANISATION_WORKSPACE_BYPASS, enabled: false })
  assert.equal(revokeRes.status, 200)
  assert.equal(revokeRes.body.administrator.workspaceBypassEnabled, false)

  assert.equal((await request(app).get('/api/auth/organisation/session').set('Cookie', supportCookie)).status, 401)
  assert.equal((await request(app).post('/api/auth/organisation/session/refresh')
    .set('Cookie', supportCookie).set('X-CSRF-Token', supportOrgLogin.body.csrfToken)).status, 401)
  assert.equal((await request(app).get(`/api/organisations/${supportOrgLogin.body.organisation.id}/workspace`)
    .set('Cookie', supportCookie)).status, 401)
  assert.equal((await request(app).post('/api/auth/organisation/login')
    .send({ username: supportAdmin.account.email, password })).status, 401)
})

it('4: denies suspended, deactivated, or pending administrators even if bypass permission is configured', async () => {
  const suspended = await createPlatformAdmin({ role: 'SUPER_ADMIN', suspendedAt: new Date() })
  const deactivated = await createPlatformAdmin({ role: 'SUPER_ADMIN', revokedAt: new Date() })
  const pending = await createPlatformAdmin({ role: 'SUPER_ADMIN', activatedAt: null })
  const suspendedAccount = await createPlatformAdmin({ role: 'SUPER_ADMIN', accountStatus: 'SUSPENDED' })

  for (const candidate of [suspended, deactivated, pending, suspendedAccount]) {
    const res = await request(app)
      .post('/api/auth/organisation/login')
      .send({ username: candidate.account.email, password })
    assert.equal(res.status, 403)
  }
})

it('5, 6, 12: keeps regular user onboarding and customer memberships isolated from STOXA Sandbox and vice versa', async () => {
  // Regular new user gets SETUP onboarding session.
  const regularEmail = `regular-${randomUUID()}@example.test`
  const regularUsername = `reg${randomUUID().replaceAll('-', '').slice(0, 18)}`
  const regular = await prisma.account.create({
    data: {
      email: regularEmail,
      username: regularUsername,
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
      passwordHash: await hashPassword(password),
    },
  })
  createdAccountIds.push(regular.id)

  const regularLogin = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: regularEmail, password })
  assert.equal(regularLogin.status, 200)
  assert.equal(regularLogin.body.accessMode, 'STANDARD')
  assert.equal(regularLogin.body.sessionKind, 'SETUP')
  assert.equal(regularLogin.body.onboardingRequired, true)
  assert.equal(regularLogin.body.organisationRequired, true)

  const sandbox = await ensureSandboxOrganisation()
  const regularCookie = cookiePair(regularLogin.headers['set-cookie'])
  assert.equal((await request(app).get(`/api/organisations/${sandbox.id}/workspace`).set('Cookie', regularCookie)).status, 403)

  // Existing customer with org cannot access sandbox, and admin preview cannot access customer org.
  const { account: memberAccount, org: customerOrg } = await createCustomerWithOrg()
  const memberLogin = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: memberAccount.email, password })
  assert.equal(memberLogin.status, 200)
  assert.equal(memberLogin.body.accessMode, 'STANDARD')
  assert.equal(memberLogin.body.organisationId, customerOrg.id)
  const memberCookie = cookiePair(memberLogin.headers['set-cookie'])
  assert.equal((await request(app).get(`/api/organisations/${sandbox.id}/workspace`).set('Cookie', memberCookie)).status, 403)

  const superAdmin = await createPlatformAdmin({ role: 'SUPER_ADMIN' })
  const adminLogin = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: superAdmin.account.email, password, signInAsAdmin: true })
  assert.equal(adminLogin.status, 200)
  const adminCookie = cookiePair(adminLogin.headers['set-cookie'])

  assert.equal((await request(app).get(`/api/organisations/${customerOrg.id}/workspace`).set('Cookie', adminCookie)).status, 403)
  assert.equal((await request(app).get(`/api/organisations/${customerOrg.id}/onboarding`).set('Cookie', adminCookie)).status, 403)
  assert.equal((await request(app).get(`/api/organisations/${customerOrg.id}/subscription`).set('Cookie', adminCookie)).status, 403)

  const isolationAudit = await prisma.auditEvent.findFirst({
    where: { actorAccountId: superAdmin.account.id, action: 'ADMIN_CROSS_TENANT_ACCESS_DENIED' },
  })
  assert.ok(isolationAudit)
})

it('7, 8, 14: supports session restoration, token refresh, expiry rejection, and clean sign-out without affecting Admin Portal session', async () => {
  const { account } = await createPlatformAdmin({ role: 'SUPER_ADMIN' })

  const platformLogin = await request(app)
    .post('/api/auth/platform/login')
    .send({ identifier: account.email, password })
  assert.equal(platformLogin.status, 200)
  const platformCookie = cookiePair(platformLogin.headers['set-cookie'])

  const login = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.email, password, signInAsAdmin: true })
  assert.equal(login.status, 200)
  const cookie = cookiePair(login.headers['set-cookie'])
  const csrf = login.body.csrfToken

  // Session restoration on refresh.
  const restored = await request(app)
    .get('/api/auth/organisation/session')
    .set('Cookie', cookie)
  assert.equal(restored.status, 200)
  assert.equal(restored.body.accessMode, 'ADMIN_PREVIEW')
  assert.equal(restored.body.redirectTo, '/workspace')
  assert.equal(restored.body.organisation.name, 'STOXA Sandbox')
  assert.equal(restored.body.administrator.role, 'SUPER_ADMIN')

  // Session token refresh.
  const refreshed = await request(app)
    .post('/api/auth/organisation/session/refresh')
    .set('Cookie', cookie)
    .set('X-CSRF-Token', csrf)
  assert.equal(refreshed.status, 200)
  assert.ok(Date.parse(refreshed.body.sessionExpiresAt) > Date.now())

  // Sign-out clears Organisation Portal session while Admin Portal session remains active.
  const logout = await request(app)
    .post('/api/auth/organisation/logout')
    .set('Cookie', cookie)
    .set('X-CSRF-Token', refreshed.body.csrfToken)
  assert.equal(logout.status, 204)
  assert.equal((await request(app).get('/api/auth/organisation/session').set('Cookie', cookie)).status, 401)
  assert.equal((await request(app).get('/api/auth/platform/session').set('Cookie', platformCookie)).status, 200)

  const signOutAudit = await prisma.auditEvent.findFirst({
    where: { actorAccountId: account.id, action: 'ADMIN_PREVIEW_SIGNED_OUT' },
  })
  assert.ok(signOutAudit)

  // Expired ADMIN_PREVIEW token is rejected.
  const login2 = await request(app)
    .post('/api/auth/organisation/login')
    .send({ username: account.email, password, signInAsAdmin: true })
  assert.equal(login2.status, 200)
  const cookie2 = cookiePair(login2.headers['set-cookie'])
  await prisma.session.updateMany({
    where: { accountId: account.id, portal: 'ORGANISATION', accessMode: 'ADMIN_PREVIEW', revokedAt: null },
    data: { expiresAt: new Date(Date.now() - 1000) },
  })
  assert.equal((await request(app).get('/api/auth/organisation/session').set('Cookie', cookie2)).status, 401)
  assert.equal(csrfTokenFor(login2.body.sessionToken), login2.body.csrfToken)
})
