import { Router } from 'express'
import { timingSafeEqual } from 'node:crypto'
import { authenticate } from '../../middleware/authenticate.js'
import { csrfProtection } from '../../middleware/csrf.js'
import { asyncHandler } from '../../utils/asyncHandler.js'
import { complimentaryAction } from './complimentary.service.js'
import { runBillingSchedule, deliverBillingNotices } from './billing-worker.js'
const router = Router()
router.post('/organisations/:organisationId/complimentary', authenticate, csrfProtection,
  asyncHandler(async (req, res) => res.json(await complimentaryAction(req.params.organisationId, req.account.id, req.body))))
const run = asyncHandler(async (req, res) => {
  const secret = req.method === 'GET' ? process.env.CRON_SECRET : process.env.BILLING_WORKER_SECRET
  const provided = req.get('authorization') ?? ''
  const expected = `Bearer ${secret}`
  if (!secret || secret.length < 32 || Buffer.byteLength(provided) !== Buffer.byteLength(expected) ||
      !timingSafeEqual(Buffer.from(provided), Buffer.from(expected))) return res.status(401).json({ code: 'UNAUTHORIZED' })
  if (process.env.BILLING_SCHEDULER_ENABLED !== 'true') return res.status(503).json({ code: 'BILLING_SCHEDULER_DISABLED' })
  res.json({ schedule: await runBillingSchedule(), notices: await deliverBillingNotices() })
})
router.get('/run', run)
router.post('/run', run)
export default router
