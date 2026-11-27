import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

// dotenv so a local run picks up backend/.env. On Vercel the values come from
// the project's environment variables and there is no .env file.
config({ quiet: true })

/**
 * The Prisma CLI reads this, including during the deploy build.
 *
 * It deliberately reads process.env directly instead of importing
 * src/config/env.js. That module validates the whole runtime environment and
 * refuses to load without every secret, which is correct for the server but
 * wrong for `prisma generate`: the build would fail over a pepper it never
 * uses, and it would fail specifically when those values are stored as
 * runtime-only secrets. Generation needs the connection string and nothing
 * else.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  datasource: {
    url: process.env.DATABASE_URL,
    shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  },
})
