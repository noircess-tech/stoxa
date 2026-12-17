import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { prisma } from '../../config/database.js'
import { conflict } from '../../utils/AppError.js'

function key() {
  const raw = process.env.BILLING_AUTHORIZATION_KEY
  if (!raw || !/^[A-Za-z0-9+/]{43}=$/.test(raw)) throw conflict('BILLING_KEY_UNAVAILABLE', 'Secure card storage is not configured.')
  const result = Buffer.from(raw, 'base64')
  if (result.length !== 32) throw conflict('BILLING_KEY_UNAVAILABLE', 'Secure card storage is not configured.')
  return result
}
export function encryptAuthorization(code) {
  const iv = randomBytes(12), cipher = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([cipher.update(code, 'utf8'), cipher.final()])
  return ['v1', iv.toString('base64'), cipher.getAuthTag().toString('base64'), body.toString('base64')].join('.')
}
export function decryptAuthorization(value) {
  const [version, iv, tag, body] = value.split('.')
  if (version !== 'v1') throw new Error('Unsupported authorization encoding')
  const decipher = createDecipheriv('aes-256-gcm', key(), Buffer.from(iv, 'base64'))
  decipher.setAuthTag(Buffer.from(tag, 'base64'))
  return Buffer.concat([decipher.update(Buffer.from(body, 'base64')), decipher.final()]).toString('utf8')
}
// Only call after provider settlement verification. No key => no automatic billing capability.
export async function saveVerifiedAuthorization(attempt, data) {
  if (!process.env.BILLING_AUTHORIZATION_KEY || attempt.method !== 'CARD' ||
      attempt.consent?.accepted !== true || !attempt.consent.termsVersion ||
      data.authorization?.reusable !== true || !data.authorization.authorization_code ||
      !data.customer?.email || !attempt.subscription?.organisationId ||
      !Number.isFinite(Date.parse(attempt.consent.acceptedAt))) return
  const organisationId = attempt.subscription.organisationId
  const encryptedCode = encryptAuthorization(data.authorization.authorization_code)
  await prisma.$transaction(async tx => {
    await tx.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${organisationId}, 0))::text`
    const sub = await tx.subscription.findUnique({ where: { organisationId } })
    if (!sub || sub.renewalCancelledAt || sub.trialCancelledAt || sub.status === 'CANCELLED') return
    const existing = await tx.billingAuthorization.findUnique({ where: { organisationId } })
    if (existing?.sourcePaymentId === attempt.id) return
    const saved = { encryptedCode, email: data.customer.email, sourcePaymentId: attempt.id,
      termsVersion: attempt.consent.termsVersion,
      consentedAt: new Date(attempt.consent.acceptedAt), revokedAt: null }
    await tx.billingAuthorization.upsert({ where: { organisationId }, create: { organisationId, ...saved }, update: saved })
  })
}
