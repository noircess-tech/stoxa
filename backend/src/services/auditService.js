import { prisma } from '../config/database.js'

const SENSITIVE_KEY_PATTERN = /password|token|secret|verifier|codehash|hash|cookie|authorization/i

function sanitizeDetails(details) {
  if (!details || typeof details !== 'object' || Array.isArray(details)) return undefined
  const clean = {}
  for (const [key, value] of Object.entries(details)) {
    if (SENSITIVE_KEY_PATTERN.test(key)) continue
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = sanitizeDetails(value)
      if (nested && Object.keys(nested).length > 0) clean[key] = nested
    } else if (value !== undefined) {
      clean[key] = value
    }
  }
  return Object.keys(clean).length > 0 ? clean : undefined
}

export async function recordAuditEvent({
  tx = prisma,
  portal = 'ORGANISATION',
  action,
  actorAccountId = null,
  actorAdminId = null,
  targetAdminId = null,
  organisationId = null,
  details = undefined,
}) {
  if (!action) return null
  return tx.auditEvent.create({
    data: {
      portal,
      action,
      actorAccountId,
      actorAdminId,
      targetAdminId,
      organisationId,
      details: sanitizeDetails(details),
    },
  })
}
