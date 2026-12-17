import { configurationCatalogue } from '../subscriptions/configuration.catalogue.js'
import { Router } from 'express'
import { createRateLimiter } from '../../middleware/rateLimiter.js'
import * as controller from './subscription.controller.js'

const router = Router()

// Public and unauthenticated, so it is rate limited. The limit is generous:
// the plan page fetches this on every visit and a retry is normal.
const plansLimiter = createRateLimiter({ scope: 'subscription:plansLimiter',
  windowMs: 60 * 1000,
  max: 60,
  code: 'PLANS_RATE_LIMITED',
  message: 'Too many requests. Wait a moment before trying again.',
})

router.get('/configuration', plansLimiter, (_request, response) => response.json(configurationCatalogue()))

router.get('/plans', plansLimiter, controller.listPlans)

export default router
