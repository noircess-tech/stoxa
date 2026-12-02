// Run only for Vercel production builds, before publishing code that needs new columns.
// Preview builds MUST NOT migrate their (potentially shared) DATABASE_URL.
import { spawnSync } from 'node:child_process'
if (process.env.VERCEL_ENV === 'production') {
  if (!process.env.DATABASE_URL) throw new Error('Production DATABASE_URL is required before migration.')
  const result = spawnSync(process.execPath, ['node_modules/prisma/build/index.js', 'migrate', 'deploy'], {
    stdio: 'inherit', env: process.env,
  })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
} else {
  console.log('Database migration skipped outside Vercel production.')
}
