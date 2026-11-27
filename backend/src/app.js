import cookieParser from 'cookie-parser'
import express from 'express'
import { corsMiddleware } from './config/cors.js'
import { prisma } from './config/database.js'
import { securityMiddleware } from './config/security.js'
import { errorHandler } from './middleware/errorHandler.js'
import { notFound } from './middleware/notFound.js'
import { requestId } from './middleware/requestId.js'
import authRoutes from './modules/authentication/auth.routes.js'
import organisationRoutes from './modules/organisations/organisation.routes.js'
import publicRoutes from './modules/public/public.routes.js'
import subscriptionRoutes from './modules/subscription/subscription.routes.js'

export const app = express()

app.disable('x-powered-by')

// Behind a load balancer or Vercel, req.ip is the proxy unless this is set.
// Without it every per-IP rate limit keys on the proxy and is bypassable.
app.set('trust proxy', 1)

app.use(requestId)
app.use(securityMiddleware, corsMiddleware)
app.use(express.json({ limit: '100kb' }))
app.use(cookieParser())

app.get('/api/health', async (_request, response) => {
  try {
    await prisma.$queryRaw`SELECT 1`
    response.json({ status: 'ok', database: 'connected' })
  } catch (error) {
    console.error('Database health check failed.', error)
    response.status(503).json({ status: 'unavailable', database: 'disconnected' })
  }
})

app.use('/api/auth', authRoutes)
app.use('/api/organisations', organisationRoutes)
app.use('/api/subscription', subscriptionRoutes)
app.use('/api/public', publicRoutes)

app.use(notFound)
app.use(errorHandler)
