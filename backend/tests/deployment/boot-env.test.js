import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const root = fileURLToPath(new URL('../../../', import.meta.url))
const apiEntryUrl = new URL('../../../api/index.js', import.meta.url).href

/**
 * Booting the deployed function with an incomplete environment must fail with
 * a message that names the variable and says where to set it.
 *
 * Without this, a missing value shows up as an opaque 500 on the deployed site
 * and the message talks about a file that does not exist there. Each case runs
 * in its own process because the module caches env on first import.
 */
async function bootWith(env) {
  const script = `
    const required = { ...process.env }
    ${Object.keys(env).map((key) => `process.env.${key} = ${JSON.stringify(env[key])}`).join('\n')}
    try {
      await import(${JSON.stringify(apiEntryUrl)})
      console.log('BOOTED')
    } catch (error) {
      console.log('ERROR:' + error.message)
    }
  `
  const { stdout } = await run(process.execPath, ['--input-type=module', '-e', script], {
    // Run from the repo root, where there is no .env. dotenv resolves relative
    // to the working directory, so running from backend/ would silently load
    // local values and hide a missing-variable failure. Vercel's function runs
    // from the project root for the same reason.
    cwd: root,
    env: { PATH: process.env.PATH, NODE_ENV: 'production' },
  })
  return stdout.trim()
}

const validPepper = 'a'.repeat(43)
const databaseUrl = 'postgresql://user:pass@127.0.0.1:5432/stoxa'

describe('boot-time environment', () => {
  for (const name of ['DATABASE_URL', 'VERIFICATION_PEPPER', 'SESSION_PEPPER']) {
    it(`names ${name} and where to set it when it is missing`, async () => {
      const env = { DATABASE_URL: databaseUrl, VERIFICATION_PEPPER: validPepper, SESSION_PEPPER: validPepper }
      delete env[name]

      const output = await bootWith(env)

      assert.match(output, new RegExp(`Missing ${name}`), `${name} must be named in the failure`)
      assert.match(output, /Environment Variables/, 'the message must mention the deployment setting, not only backend/.env')
    })
  }

  it('rejects a secret that is too short to be safe', async () => {
    const output = await bootWith({
      DATABASE_URL: databaseUrl,
      VERIFICATION_PEPPER: 'too-short',
      SESSION_PEPPER: validPepper,
    })
    assert.match(output, /VERIFICATION_PEPPER must be at least 32 characters/)
  })

  it('boots once every required value is present', async () => {
    const output = await bootWith({
      DATABASE_URL: databaseUrl,
      VERIFICATION_PEPPER: validPepper,
      SESSION_PEPPER: validPepper,
    })
    assert.equal(output, 'BOOTED')
  })
})
