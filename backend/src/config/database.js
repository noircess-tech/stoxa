import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '../../generated/prisma/client.ts'
import { env } from './env.js'

if (!env.databaseUrl) {
  throw new Error('Set DATABASE_URL in backend/.env before starting the API.')
}

const connection = new URL(env.databaseUrl)
const localConnectionLimit = connection.searchParams.get('connection_limit')
const adapter = new PrismaPg({
  connectionString: env.databaseUrl,
  max: localConnectionLimit === '1' ? 1 : undefined,
})

export const prisma = new PrismaClient({ adapter })
