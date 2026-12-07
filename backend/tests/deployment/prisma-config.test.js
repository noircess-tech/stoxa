import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { fileURLToPath, URL } from 'node:url'
import { promisify } from 'node:util'

const run = promisify(execFile)
const backend = fileURLToPath(new URL('../../', import.meta.url))
const prismaConfigUrl = new URL('../../prisma.config.js', import.meta.url).href

/**
 * `prisma generate` runs inside the deploy build, and the build must not depend
 * on the runtime secrets.
 *
 * The Prisma CLI loads its config file before doing anything. When that file
 * imported the application's env module, generation failed unless every secret
 * was present and readable during the build. Storing those as runtime-only
 * secrets is the recommended setting for them, so the build broke precisely
 * when the project was configured correctly.
 *
 * Generation needs the connection string and nothing else.
 */
async function loadConfig(env) {
  const script = `
    const config = (await import(${JSON.stringify(prismaConfigUrl)})).default
    console.log(JSON.stringify({ url: Boolean(config.datasource?.url), schema: config.schema }))
  `
  const { stdout } = await run(process.execPath, ['--input-type=module', '-e', script], {
    cwd: backend,
    env: { PATH: process.env.PATH, DATABASE_URL: env.DATABASE_URL ?? '' },
  })
  return JSON.parse(stdout.trim())
}

describe('prisma config during a deploy build', () => {
  it('loads with only DATABASE_URL and no runtime secrets', async () => {
    const result = await loadConfig({ DATABASE_URL: 'postgresql://user:pass@127.0.0.1:5432/stoxa' })

    assert.equal(result.url, true, 'the connection string must be picked up')
    assert.equal(result.schema, 'prisma/schema.prisma')
  })

  it('does not import the application env module, which demands every secret', async () => {
    // A missing DATABASE_URL must not throw here: the CLI reports that itself,
    // and throwing would fail the build with an unrelated message.
    const result = await loadConfig({ DATABASE_URL: '' })

    assert.equal(result.url, false)
    assert.equal(result.schema, 'prisma/schema.prisma')
  })
})
