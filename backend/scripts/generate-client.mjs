// Official Prisma TypeScript generator, without downloading a Rust schema engine.
import internals from '@prisma/internals'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const require = createRequire(import.meta.url)
const { PrismaClientTsGenerator } = require('@prisma/client-generator-ts')
const generators = await internals.getGenerators({
  schemaPath: fileURLToPath(new URL('../prisma/schema.prisma', import.meta.url)),
  registry: { 'prisma-client': { type: 'in-process', generator: new PrismaClientTsGenerator() } },
  skipDownload: true, cliCommand: 'generate',
})
try { for (const generator of generators) await generator.generate() }
finally { for (const generator of generators) generator.stop() }
