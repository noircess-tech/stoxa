import express from 'express'
import { corsMiddleware } from './config/cors.js'
import { prisma } from './config/database.js'
import { securityMiddleware } from './config/security.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'

export const app = express()

app.disable('x-powered-by')
app.use(securityMiddleware, corsMiddleware, express.json())

app.get('/api/health', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    response.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed.', error)
    response.status(503).json({ status: 'unavailable', database: 'disconnected' })
  }
})

app.use(notFound)
app.use(errorHandler)
