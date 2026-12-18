import { ApiError } from '../../../services/apiRequest.js'
import { appendAuditLog, readDemoDb, writeDemoDb } from '../demoAccessStore.js'

function buildRecoveryCodes() {
  return Array.from({ length: 8 }, (_, index) => {
    const seg1 = Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, 'X')
    const seg2 = (index + 10).toString(36).toUpperCase() + Math.random().toString(36).slice(2, 5).toUpperCase()
    return `${seg1}-${seg2.slice(0, 4)}`
  })
}

export async function listDemoSessions() {
  const db = readDemoDb()
  const list = (db.security?.sessions || []).map(item => ({
    ...item,
    createdAt: Date.parse(item.createdAt),
    lastSeenAt: Date.parse(item.lastSeenAt),
    expiresAt: Date.parse(item.expiresAt),
  }))
  return list.sort((a, b) => Number(b.current) - Number(a.current) || (b.lastSeenAt || 0) - (a.lastSeenAt || 0))
}

export async function getDemoSession(sessionId) {
  const db = readDemoDb()
  const found = (db.security?.sessions || []).find(s => s.id === sessionId)
  if (!found) {
    throw new ApiError('Session could not be found.', { status: 404, code: 'NOT_FOUND' })
  }
  return { session: found }
}

export async function revokeDemoSession(sessionId) {
  const db = readDemoDb()
  const found = (db.security?.sessions || []).find(s => s.id === sessionId)
  if (!found) throw new ApiError('Session not found.', { status: 404 })
  if (found.current) throw new ApiError('You cannot revoke the current active session from here.', { status: 400 })

  const nowIso = new Date().toISOString()
  const nextSessions = db.security.sessions.map(s =>
    s.id === sessionId ? { ...s, revokedAt: nowIso } : s
  )
  const nextDb = {
    ...db,
    security: { ...db.security, sessions: nextSessions },
    auditLogs: appendAuditLog(db, {
      action: 'Session ended',
      target: found.deviceName,
      module: 'Security',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return null
}

export async function signOutDemoSession() {
  return null
}

export async function getDemoMfaStatus() {
  const db = readDemoDb()
  return {
    available: true,
    enrolled: Boolean(db.security?.mfa?.enrolled),
    method: db.security?.mfa?.method || 'TOTP',
    secret: db.security?.mfa?.secret || 'STOXA2DEMO5MFA7K',
    recoveryCodes: db.security?.mfa?.recoveryCodes || [],
    recoveryCodesCount: (db.security?.mfa?.recoveryCodes || []).length,
  }
}

export async function beginDemoMfaEnrollment() {
  const db = readDemoDb()
  const secret = db.security?.mfa?.secret || 'STOXA2DEMO5MFA7K'
  return {
    available: true,
    secret,
    otpauthUri: `otpauth://totp/STOXA%20Demo:amani@mwangaza-demo.stoxa.app?secret=${secret}&issuer=STOXA`,
  }
}

export async function verifyDemoMfaEnrollment(code) {
  if (!/^\d{6}$/.test(String(code || '').trim())) {
    throw new ApiError('Enter a valid 6-digit verification code.', { status: 422 })
  }
  const db = readDemoDb()
  const codes = buildRecoveryCodes()
  const nextDb = {
    ...db,
    security: {
      ...db.security,
      mfa: {
        ...db.security.mfa,
        enrolled: true,
        method: 'TOTP',
        recoveryCodes: codes,
      },
    },
    auditLogs: appendAuditLog(db, {
      action: 'MFA enrolled',
      target: 'Authenticator app (TOTP)',
      module: 'Security',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { enrolled: true, method: 'TOTP', recoveryCodes: codes }
}

export async function disableDemoMfa() {
  const db = readDemoDb()
  const nextDb = {
    ...db,
    security: {
      ...db.security,
      mfa: { ...db.security.mfa, enrolled: false, recoveryCodes: [] },
    },
    auditLogs: appendAuditLog(db, {
      action: 'MFA disabled',
      target: 'Demo account',
      module: 'Security',
      status: 'warning',
    }),
  }
  writeDemoDb(nextDb)
  return { enrolled: false, recoveryCodes: [] }
}

export async function regenerateDemoRecoveryCodes() {
  const db = readDemoDb()
  const codes = buildRecoveryCodes()
  const nextDb = {
    ...db,
    security: {
      ...db.security,
      mfa: {
        ...db.security.mfa,
        enrolled: true,
        recoveryCodes: codes,
      },
    },
    auditLogs: appendAuditLog(db, {
      action: 'Recovery codes regenerated',
      target: `${codes.length} new codes`,
      module: 'Security',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return { recoveryCodes: codes }
}

export async function getDemoMfaPolicy() {
  const db = readDemoDb()
  return {
    available: true,
    ...(db.security?.mfaPolicy || {
      requirement: 'optional',
      sessionTimeoutMinutes: 480,
      inactivityTimeoutMinutes: 30,
    }),
  }
}

export async function updateDemoMfaPolicy(payload) {
  const db = readDemoDb()
  const nextPolicy = {
    available: true,
    requirement: payload.requirement || db.security?.mfaPolicy?.requirement || 'optional',
    sessionTimeoutMinutes: Number(payload.sessionTimeoutMinutes || db.security?.mfaPolicy?.sessionTimeoutMinutes || 480),
    inactivityTimeoutMinutes: Number(payload.inactivityTimeoutMinutes || db.security?.mfaPolicy?.inactivityTimeoutMinutes || 30),
  }
  const nextDb = {
    ...db,
    security: {
      ...db.security,
      mfaPolicy: nextPolicy,
    },
    auditLogs: appendAuditLog(db, {
      action: 'MFA policy updated',
      target: `${nextPolicy.requirement} (${nextPolicy.sessionTimeoutMinutes} min session)`,
      module: 'Security',
      status: 'success',
    }),
  }
  writeDemoDb(nextDb)
  return nextPolicy
}
