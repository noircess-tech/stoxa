import { platformAuthRoutes } from './modules/platform/platform-auth.routes.js'
import { platformRoutes } from './modules/platform/platform.routes.js'
import billingOperationsRoutes from './modules/subscriptions/billing-operations.routes.js'
import storageCleanupRoutes from './modules/storage/storage-cleanup.routes.js'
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
import { handle as paystackWebhook } from './modules/payments/payment.webhook.controller.js'
import subscriptionRoutes from './modules/subscription/subscription.routes.js'

export const app = express()

app.disable('x-powered-by')

// Behind a load balancer or Vercel, req.ip is the proxy unless this is set.
// Without it every per-IP rate limit keys on the proxy and is bypassable.
app.set('trust proxy', 1)

app.use(requestId)
app.use(securityMiddleware, corsMiddleware)

/**
 * The webhook must be mounted BEFORE express.json.
 *
 * Its signature is computed over the exact bytes Paystack sent. Once the JSON
 * parser has run, those bytes are gone — re-serialising produces different
 * whitespace and key order, and a genuinely valid signature stops matching.
 * express.raw here keeps the body as a Buffer for the one route that needs it.
 */
app.post('/api/payments/webhook', express.raw({ type: '*/*', limit: '100kb' }), paystackWebhook)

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

app.use('/api/auth/platform', platformAuthRoutes)
app.use('/api/platform', platformRoutes)
app.use('/api/auth', authRoutes)
app.use('/api/billing-operations', billingOperationsRoutes)
app.use('/api/storage-cleanup', storageCleanupRoutes)
app.use('/api/organisations', organisationRoutes)
app.use('/api/subscription', subscriptionRoutes)
app.use('/api/public', publicRoutes)

app.use(notFound)
app.use(errorHandler)
