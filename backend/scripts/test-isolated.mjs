// Never reads a production DATABASE_URL or contacts a payment/email provider.
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import { readdir, readFile } from 'node:fs/promises'
import { spawn } from 'node:child_process'
import { fileURLToPath } from 'node:url'
const backend = fileURLToPath(new URL('../', import.meta.url))
const root = new URL('../prisma/migrations/', import.meta.url)
const db = new PGlite()
const server = new PGLiteSocketServer({ db, host: '127.0.0.1', port: 0, maxConnections: 1 })
try {
  for (const name of (await readdir(root)).sort()) {
    if (name.endsWith('.toml')) continue
    const sql = await readFile(new URL(`${name}/migration.sql`, root), 'utf8')
    if (name === '20261130120000_trial_pending_and_active_trial') {
      const split = sql.indexOf('UPDATE "Subscription"')
      await db.exec(sql.slice(0, split)); await db.exec(sql.slice(split))
    } else await db.exec(sql)
  }
  await server.start()
  const conn = new URL('postgresql://postgres:postgres@' + server.getServerConn() + '/postgres')
  conn.searchParams.set('connection_limit', '1')
  const env = {
    PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: 'development',
    DATABASE_URL: conn.href, VERIFICATION_PEPPER: 'isolated-local-fixture-verification-000000000000',
    SESSION_PEPPER: 'isolated-local-fixture-session-00000000000000000', LOG_VERIFICATION_CODES: 'false',
    RESEND_API_KEY: '', RESEND_FROM: '', STOXA: '', PAYSTACK_SECRET_KEY: '', PAYSTACK_PUBLIC_KEY: '',
    BILLING_SCHEDULER_ENABLED: 'false', BILLING_AUTOMATIC_COLLECTION_ENABLED: 'false', BILLING_NOTICES_ENABLED: 'false',
    BILLING_AUTHORIZATION_KEY: '', CRON_SECRET: '', BILLING_WORKER_SECRET: '',
  }
  const args = process.argv.slice(2)
  const child = spawn(process.execPath, ['--test', '--test-concurrency=1', ...(args.length ? args : [
    'tests/integration/*.test.js', 'tests/security/*.test.js', 'tests/deployment/*.test.js',
  ])], { cwd: backend, env, stdio: 'inherit' })
  process.exitCode = await new Promise(resolve => { child.on('error', error => { console.error(error); resolve(1) }); child.on('exit', code => resolve(code ?? 1)) })
} finally { await server.stop(); await db.close() }
