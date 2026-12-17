import { asyncHandler } from '../../utils/asyncHandler.js'
import { AppError } from '../../utils/AppError.js'
import { parseOrThrow } from './validation.js'
import {
  parseSignup,
  parseChallengeId,
  parseVerification,
  parseSignIn,
  parseProfile,
  parseChangePassword,
} from './auth.validation.js'
import * as service from './auth.service.js'
import { findAccountForSignIn } from './auth.repository.js'
import { setSessionCookie } from './session.cookie.js'
import { csrfTokenFor } from '../../middleware/csrf.js'

/**
 * Organisation account registration.
 */
export const signup = asyncHandler(async (request, response) => {
  const input = parseOrThrow(parseSignup(request.body))

  const result = await service.signup(input)

  response.status(202).json(result)
})

/**
 * Resend email verification code.
 */
export const resend = asyncHandler(async (request, response) => {
  const { challengeId } = parseOrThrow(
    parseChallengeId(request.body)
  )

  const result = await service.resend(challengeId)

  response.status(202).json(result)
})

/**
 * Verify account email address.
 */
export const verify = asyncHandler(async (request, response) => {
  const { challengeId, code } = parseOrThrow(
    parseVerification(request.body)
  )

  const {
    body,
    sessionToken,
    sessionExpiresAt,
  } = await service.verifyEmail(challengeId, code)

  setSessionCookie(
    response,
    sessionToken,
    sessionExpiresAt
  )

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(sessionToken),
    sessionToken,
    sessionExpiresAt: sessionExpiresAt.toISOString(),
  })
})

/**
 * Prepare organisation or administrator authentication.
 *
 * The administrator sign-in flag only determines which
 * credentials the authentication service validates.
 * It does not grant administrator privileges.
 */
export const prepareSignIn = asyncHandler(
  async (request, response, next) => {
    const {
      signInAsAdmin = false,
      ...credentials
    } = request.body ?? {}

    if (typeof signInAsAdmin !== 'boolean') {
      throw new AppError(
        'INVALID_SIGN_IN_MODE',
        'Invalid sign-in mode.',
        400
      )
    }

    const input = parseOrThrow(
      parseSignIn(credentials)
    )

    const account = await findAccountForSignIn(input)

    response.locals.signIn = {
      input: {
        ...input,
        signInAsAdmin,
      },
      account,
    }

    next()
  }
)

/**
 * Authenticate the account and establish the appropriate
 * organisation or administrator workspace session.
 */
export const signIn = asyncHandler(async (request, response) => {
  const { input, account } = response.locals.signIn

  const {
    body,
    sessionToken,
    sessionExpiresAt,
  } = await service.signIn(input, account)

  setSessionCookie(
    response,
    sessionToken,
    sessionExpiresAt
  )

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(sessionToken),
    sessionToken,
    sessionExpiresAt: sessionExpiresAt.toISOString(),
  })
})

/**
 * Restore the current authenticated session.
 *
 * The session token is not returned again because
 * the browser already holds it in its HttpOnly cookie.
 */
export const session = asyncHandler(async (request, response) => {
  const body = await service.currentSession(
    request.session
  )

  response.status(200).json({
    ...body,
    csrfToken: csrfTokenFor(request.session.token),
  })
})

/**
 * Retrieve account organisation memberships.
 */
export const memberships = asyncHandler(
  async (request, response) => {
    const memberships = await service.listMemberships(
      request.account.id
    )

    response
      .set('Cache-Control', 'no-store')
      .json({ memberships })
  }
)

/**
 * Update authenticated account profile.
 */
export const updateProfile = asyncHandler(
  async (request, response) => {
    const input = parseOrThrow(
      parseProfile(request.body)
    )

    const result = await service.updateProfile(
      request.session,
      input
    )

    response.status(200).json(result)
  }
)

/**
 * Change the authenticated account's password.
 */
export const changePassword = asyncHandler(
  async (request, response) => {
    const input = parseOrThrow(
      parseChangePassword(request.body)
    )

    await service.changePassword(
      request.session,
      input
    )

    response.status(200).json({ ok: true })
  }
)