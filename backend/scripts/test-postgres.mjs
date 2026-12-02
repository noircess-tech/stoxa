// Real PostgreSQL integration runner. Creates and drops ONLY its own random local test DB.
// Never accepts DATABASE_URL as an administrative target or connects to a remote host.
import pg from 'pg'
import { randomUUID } from 'node:crypto'
import { readdir, readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const raw = process.env.STOXA_TEST_POSTGRES_ADMIN_URL
if (!raw) throw new Error('Set STOXA_TEST_POSTGRES_ADMIN_URL to an isolated localhost PostgreSQL service.')
const url = new URL(raw)
if (!['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname)) throw new Error('Only an isolated local PostgreSQL service is allowed.')
const databaseName = `stoxa_test_${randomUUID().replaceAll('-', '')}`
const admin = new pg.Client({ connectionString: url.href })
await admin.connect()
let database, created = false
try {
  await admin.query(`CREATE DATABASE "${databaseName}"`)
  created = true
  url.pathname = `/${databaseName}`
  database = new pg.Client({ connectionString: url.href })
  await database.connect()
  const migrations = new URL('../prisma/migrations/', import.meta.url)
  for (const name of (await readdir(migrations)).sort()) {
    if (name.endsWith('.toml')) continue
    const sql = await readFile(new URL(`${name}/migration.sql`, migrations), 'utf8')
    if (name === '20261130120000_trial_pending_and_active_trial') {
      // Historical production migration requires enum additions committed before use.
      const index = sql.indexOf('UPDATE "Subscription"')
      await database.query(sql.slice(0, index)); await database.query(sql.slice(index))
    } else await database.query(sql)
  }
  await database.end(); database = null
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'development', DATABASE_URL: url.href,
    VERIFICATION_PEPPER: 'isolated-local-fixture-verification-000000000000',
    SESSION_PEPPER: 'isolated-local-fixture-session-00000000000000000', LOG_VERIFICATION_CODES: 'false',
    RESEND_API_KEY: '', RESEND_FROM: '', STOXA: '', PAYSTACK_SECRET_KEY: '', PAYSTACK_PUBLIC_KEY: '',
    BILLING_SCHEDULER_ENABLED: 'false', BILLING_AUTOMATIC_COLLECTION_ENABLED: 'false', BILLING_NOTICES_ENABLED: 'false',
    BILLING_AUTHORIZATION_KEY: '', CRON_SECRET: '', BILLING_WORKER_SECRET: '',
  }
  const args = process.argv.slice(2)
  const child = spawn(process.execPath, ['--test', '--test-concurrency=1', ...(args.length ? args : [
    'tests/integration/*.test.js', 'tests/security/*.test.js', 'tests/deployment/*.test.js',
  ])], { cwd: fileURLToPath(new URL('../', import.meta.url)), env, stdio: 'inherit' })
  process.exitCode = await new Promise(resolve => {
    child.on('error', error => { console.error(error); resolve(1) })
    child.on('exit', code => resolve(code ?? 1))
  })
} finally {
  if (database) await database.end()
  if (created) await admin.query(`DROP DATABASE "${databaseName}" WITH (FORCE)`)
  await admin.end()
}
