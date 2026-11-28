import { Router } from 'express'
import { authenticate } from '../../middleware/authenticate.js'
import { csrfProtection } from '../../middleware/csrf.js'
import * as controller from './session.controller.js'

const router = Router()

/**
 * Sign-out is CSRF-protected because it is a state-changing POST. The mobile
 * client sends a bearer token, which csrfProtection exempts, so it works there
 * without a token.
 */
router.post('/logout', authenticate, csrfProtection, controller.signOut)

/* Reads: no CSRF token, because the client needs none to make them. */
router.get('/sessions', authenticate, controller.list)

router.post('/session/refresh', authenticate, csrfProtection, controller.refresh)

router.post('/sessions/:sessionId/revoke', authenticate, csrfProtection, controller.revoke)

export default router
