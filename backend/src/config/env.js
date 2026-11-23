import { config } from 'dotenv'

config({ quiet: true })

const port = Number(process.env.PORT || 4000)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.')
}

export const env = {
  host: process.env.HOST || '127.0.0.1',
  port,
  frontendOrigin: process.env.FRONTEND_ORIGIN || 'http://localhost:5173',
  databaseUrl: process.env.DATABASE_URL,
  shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
}
