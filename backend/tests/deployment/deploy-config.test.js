import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'

/**
 * Guards the deploy configuration.
 *
 * Both defects these assertions catch shipped through a green build in other
 * projects, and neither is visible from unit tests:
 *
 *  1. `/api/*` never reaching the function, because the rewrite is missing.
 *     The site looks fine; every API call returns Vercel's own 404.
 *  2. The SPA rewrite swallowing `/api`, which turns a JSON 404 into an HTML
 *     page and makes the client fail with a parse error instead.
 *
 * There is also no way to exercise Vercel's routing locally, so these checks
 * are the cheapest available substitute.
 */
const root = fileURLToPath(new URL('../../../', import.meta.url))
const read = (relative) => readFileSync(`${root}${relative}`, 'utf8')
const json = (relative) => JSON.parse(read(relative))

describe('vercel.json', () => {
  it('exists at the deployment root', () => {
    assert.ok(existsSync(`${root}vercel.json`), 'vercel.json must sit at the repo root')
  })

  it('routes every /api path to the serverless function', () => {
    const { rewrites } = json('vercel.json')
    const api = rewrites.find((rule) => rule.source.startsWith('/api'))
    assert.ok(api, 'a rewrite for /api/:path* is required')
    assert.equal(api.source, '/api/:path*')
    assert.equal(api.destination, '/api')
  })

  it('keeps the SPA fallback away from /api', () => {
    const { rewrites } = json('vercel.json')
    const spa = rewrites.find((rule) => rule.destination === '/index.html')
    assert.ok(spa, 'the SPA needs a fallback rewrite for client-side routes')

    // The pattern must not match anything under /api, or a missing endpoint
    // answers with index.html instead of JSON.
    const pattern = new RegExp(`^${spa.source}$`)
    assert.ok(pattern.test('/login'), 'SPA rewrite should match a client route')
    assert.ok(!pattern.test('/api/health'), 'SPA rewrite must not match /api/health')
    assert.ok(!pattern.test('/api/auth/organisation/signup'), 'SPA rewrite must not match nested API paths')
  })

  it('points the build at the frontend', () => {
    const config = json('vercel.json')
    assert.equal(config.outputDirectory, 'frontend/dist')
    assert.match(config.buildCommand, /frontend/)
  })

  it('defaults the production frontend build to the same-origin API', () => {
    const { buildCommand } = json('vercel.json')
    assert.ok(buildCommand.includes('VITE_API_URL=${VITE_API_URL:-/}'))
  })

  it('declares the function entry point that exists', () => {
    const config = json('vercel.json')
    for (const path of Object.keys(config.functions)) {
      assert.ok(existsSync(`${root}${path}`), `${path} is listed as a function but does not exist`)
    }
  })

  it('installs backend dependencies, not only the frontend', () => {
    const { installCommand } = json('vercel.json')
    // The build runs the pinned backend Prisma CLI. If backend dependencies are
    // not installed first, npx resolves prisma from the registry instead and a
    // future major publishes a CLI where `generate` no longer exists, which
    // fails the build with a message about a command that was never called.
    assert.match(installCommand, /--prefix backend/, 'backend dependencies must be installed in the build')
  })

  it('runs Prisma through the pinned local binary, never through npx', () => {
    const { installCommand } = json('vercel.json')
    assert.match(installCommand, /node_modules\/\.bin\/prisma generate/)
    assert.ok(!/npx\s+prisma/.test(installCommand), 'npx can resolve a different Prisma major from the registry')
  })

  it('includes the generated Prisma client in the deployed API function', () => {
    const { functions } = json('vercel.json')
    assert.equal(functions['api/index.js'].includeFiles, 'backend/generated/prisma/**')
  })

  it('has a root package.json providing the function dependencies', () => {
    const pkg = json('package.json')
    for (const dependency of ['express', '@prisma/client', 'pg', '@prisma/adapter-pg']) {
      assert.ok(pkg.dependencies[dependency], `${dependency} must be a root dependency for the function to bundle`)
    }
  })
})

describe('serverless entry point', () => {
  it('exists and exports the Express app rather than listening', () => {
    const entry = read('api/index.js')
    assert.match(entry, /export default app/, 'the entry point must default-export the app')
    assert.ok(!/\.listen\(/.test(entry), 'the function must not open a listening socket')
  })
})

describe('production migration ordering', () => {
  it('applies migrations before generating the client, without running migrations in previews', async () => {
    const config = json('vercel.json')
    assert.ok(config.installCommand.indexOf('scripts/deploy-database.mjs') < config.installCommand.indexOf('prisma generate'))
    const script = read('backend/scripts/deploy-database.mjs')
    assert.match(script, /VERCEL_ENV === 'production'/)
    const { spawnSync } = await import('node:child_process')
    const run = spawnSync(process.execPath, ['scripts/deploy-database.mjs'], {
      cwd: `${root}backend`, encoding: 'utf8', env: { PATH: process.env.PATH, VERCEL_ENV: 'preview', DATABASE_URL: 'invalid-must-not-be-used' },
    })
    assert.equal(run.status, 0)
    assert.match(run.stdout, /skipped/)
    const missing = spawnSync(process.execPath, ['scripts/deploy-database.mjs'], {
      cwd: `${root}backend`, encoding: 'utf8', env: { PATH: process.env.PATH, VERCEL_ENV: 'production' },
    })
    assert.notEqual(missing.status, 0)
    assert.match(missing.stderr, /DATABASE_URL is required/)
    assert.deepEqual(config.crons, [{ path: '/api/billing-operations/run', schedule: '0 6 * * *' }, { path: '/api/storage-cleanup/run', schedule: '0 7 * * *' }])
  })
})
