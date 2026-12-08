import { config } from 'dotenv'

config({ quiet: true })

function required(name) {
  const value = process.env[name]
  if (typeof value !== 'string' || value.trim() === '') {
    // This message is read on a deployment as often as locally, and there is
    // no backend/.env there. Naming both places stops the search for a file
    // that does not exist on the server.
    throw new Error(
      `Missing ${name}. Set it in backend/.env for local runs, or in the Vercel project's Environment Variables for a deployment.`,
    )
  }
  return value
}

/**
 * Secrets must be long enough that brute-forcing them is not the cheapest
 * attack. 32 bytes of entropy encoded is 43+ characters in base64url.
 */
function requiredSecret(name) {
  const value = required(name)
  if (value.length < 32) {
    throw new Error(`${name} must be at least 32 characters. Generate one with: openssl rand -base64 32`)
  }
  return value
}

function optional(name) {
  const value = process.env[name]
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null
}

function parseOrigin(name, fallback) {
  const value = (process.env[name] ?? fallback).trim()
  try {
    const url = new URL(value)
    if (url.origin !== value.replace(/\/$/, '')) throw new Error()
    return url.origin
  } catch {
    throw new Error(`${name} must be a bare origin such as https://app.example.com, received: ${value}`)
  }
}

const port = Number(process.env.PORT || 4000)

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('PORT must be an integer from 1 to 65535.')
}

const isProduction = process.env.NODE_ENV === 'production'

export const env = {
  isProduction,
  host: process.env.HOST || '127.0.0.1',
  port,
  frontendOrigin: parseOrigin('FRONTEND_ORIGIN', 'http://localhost:5173'),
  databaseUrl: required('DATABASE_URL'),
  shadowDatabaseUrl: process.env.SHADOW_DATABASE_URL,
  verificationPepper: requiredSecret('VERIFICATION_PEPPER'),
  sessionPepper: requiredSecret('SESSION_PEPPER'),
  sessionCookieName: process.env.SESSION_COOKIE_NAME || 'stoxa_setup_session',
  sessionTtlMinutes: Number(process.env.SESSION_TTL_MINUTES || 60),
  verificationCodeTtlMinutes: Number(process.env.VERIFICATION_CODE_TTL_MINUTES || 10),
  /**
   * Codes per challenge before the challenge is burned. Five is low enough to
   * make enumeration pointless (5 chances in 10^6) and high enough to absorb
   * genuine typos.
   */
  verificationMaxAttempts: Number(process.env.VERIFICATION_MAX_ATTEMPTS || 5),
  /**
   * In development the verification code is written to the log so the flow is
   * testable without a mail provider. It is never persisted in plain text and
   * this branch must not run in production.
   */
  logVerificationCodes: !isProduction && process.env.LOG_VERIFICATION_CODES !== 'false',

  /**
   * Email delivery. Optional at boot so the API still starts without them,
   * but signup fails loudly at send time when they are missing rather than
   * silently creating accounts nobody can verify.
   */
  // The production Vercel project originally saved the Resend key as STOXA.
  resendApiKey: optional('RESEND_API_KEY') ?? optional('STOXA'),
  resendFrom: optional('RESEND_FROM') ?? optional('RESEND_FROM_EMAIL'),
  resendVerificationTemplateId: optional('RESEND_VERIFICATION_TEMPLATE_ID'),
  resendPasswordResetTemplateId: optional('RESEND_PASSWORD_RESET_TEMPLATE_ID'),

  /**
   * Paystack. Optional at boot for the same reason as the mail keys: the API
   * must still start, but a payment request with no key configured refuses
   * loudly instead of pretending a charge was started.
   */
  paystackSecretKey: optional('PAYSTACK_SECRET_KEY'),
  /**
   * PesaLink stays off until the merchant account has bank transfer enabled in
   * Paystack. Turning it on before then would show a customer bank details they
   * cannot pay. It is a flag rather than a code change so enabling it is an
   * environment update, not a deploy.
   */
  pesalinkEnabled: optional('PESALINK_ENABLED') === 'true',
  /**
   * Enterprise trial checkout.
   *
   * Off unless explicitly switched on. A trial grants one calendar month of
   * Enterprise after a KES 50 verification charge, refunded separately, so a
   * deploy must not offer it by accident.
   */
  enterpriseTrialEnabled: optional('ENTERPRISE_TRIAL_ENABLED') === 'true',
  /**
   * Mobile money, same reasoning as PesaLink.
   *
   * Defaults to off. Paystack rejects an initialize that names a channel the
   * account does not have, rather than ignoring it, so offering M-PESA before
   * the merchant account supports it makes the request fail outright. The
   * checkout screen would promise a prompt that can never be sent.
   */
  mpesaEnabled: optional('MPESA_ENABLED') === 'true',
  // Enable only after the merchant's Till support and limits are confirmed separately.
  mpesaTillEnabled: optional('MPESA_TILL_ENABLED') === 'true',
  paystackBaseUrl: optional('PAYSTACK_BASE_URL') ?? 'https://api.paystack.co',
  /**
   * Absolute base for the URLs Paystack sends the customer back to. Must be
   * the public site, not the API host.
   */
  frontendBaseUrl: optional('FRONTEND_BASE_URL') ?? parseOrigin('FRONTEND_ORIGIN', 'http://localhost:5173'),
}
