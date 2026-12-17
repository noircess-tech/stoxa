import { it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { deployPlatformAdmin } from '../../scripts/deploy-platform-admin.mjs'

const approved = { VERCEL_ENV: 'production', PLATFORM_INITIAL_SUPER_ADMIN_EMAIL: 'approved@example.test', PLATFORM_BOOTSTRAP_CONFIRM: 'INVITE_INITIAL_SUPER_ADMIN' }
const noLoad = async () => { throw new Error('Must not load database or credentials') }
it('never imports backend code in preview/development even with bootstrap settings', async () => {
  for (const VERCEL_ENV of ['preview', 'development', undefined]) assert.equal(await deployPlatformAdmin({ environment: { ...approved, VERCEL_ENV }, load: noLoad, log() {} }), 'SKIPPED')
})
it('production deployments without an explicit bootstrap request do not access the database', async () => {
  assert.equal(await deployPlatformAdmin({ environment: { VERCEL_ENV: 'production' }, load: noLoad, log() {} }), 'SKIPPED')
})
it('rejects partial, malformed or incorrect owner confirmation before loading credentials', async () => {
  for (const environment of [{ ...approved, PLATFORM_INITIAL_SUPER_ADMIN_EMAIL: '' }, { ...approved, PLATFORM_INITIAL_SUPER_ADMIN_EMAIL: 'not-an-email' }, { ...approved, PLATFORM_BOOTSTRAP_CONFIRM: 'true' }]) {
    await assert.rejects(deployPlatformAdmin({ environment, load: noLoad, log() {} }), /requires|Invalid/)
  }
})
it('uses the normal locked bootstrap service and logs no activation token, code or email', async () => {
  let disconnected = false
  const logs = []
  const result = await deployPlatformAdmin({ environment: approved, load: async () => ({
    invite: async (...args) => { assert.deepEqual(args, [null, approved.PLATFORM_INITIAL_SUPER_ADMIN_EMAIL, 'SUPER_ADMIN', true]); return { adminId: 'public-admin-id', token: 'secret-link', code: '123456' } },
    disconnect: async () => { disconnected = true },
  }), log: line => logs.push(line) })
  assert.equal(result, 'INVITED'); assert.ok(disconnected)
  assert.match(logs.join(), /public-admin-id/)
  assert.doesNotMatch(logs.join(), /secret-link|123456|approved@example/)
})
it('treats closed bootstrap as a no-op on repeated or racing production deployments', async () => {
  let disconnected = false
  assert.equal(await deployPlatformAdmin({ environment: approved, load: async () => ({
    invite: async () => { throw Object.assign(new Error('closed'), { code: 'BOOTSTRAP_CLOSED' }) },
    disconnect: async () => { disconnected = true },
  }), log() {} }), 'CLOSED')
  assert.ok(disconnected)
})
it('fails deployment safely on mail/configuration/account conflict errors and disconnects', async () => {
  for (const code of ['EMAIL_UNAVAILABLE', 'EMAIL_DELIVERY_FAILED', 'ACCOUNT_EXISTS', undefined]) {
    let disconnected = false
    await assert.rejects(deployPlatformAdmin({ environment: approved, load: async () => ({
      invite: async () => { throw Object.assign(new Error('private-token-and-database-url'), { code }) },
      disconnect: async () => { disconnected = true },
    }), log() {} }), error => !error.message.includes('private-token') && error.message.includes(code ?? 'UNEXPECTED_ERROR'))
    assert.ok(disconnected)
  }
})
it('runs the job after the frontend build, with migration/client generation preceding it', async () => {
  const config = JSON.parse(await readFile(new URL('../../../vercel.json', import.meta.url), 'utf8'))
  assert.match(config.buildCommand, /npm run build --prefix frontend && cd backend && node scripts\/deploy-platform-admin.mjs$/)
  assert.match(config.installCommand, /deploy-database\.mjs.*prisma generate/)
})
