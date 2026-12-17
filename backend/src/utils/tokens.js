import { createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto'
import { env } from '../config/env.js'

/**
 * Verification codes are six digits, so the space is 10^6 — enumerable
 * offline in milliseconds. They are therefore stored as an HMAC, never in
 * plain text, and never returned in an API response.
 *
 * HMAC (not scrypt) is deliberate: the secret is already high-entropy-typed
 * but tiny, and the pepper is what makes a database leak useless. A slow KDF
 * on a 6-digit value adds no real strength and turns verification into a
 * CPU-exhaustion lever.
 */
export function generateCode() {
  return String(randomInt(0, 1_000_000)).padStart(6, '0')
}

export function codeVerifier(code, challengeId) {
  return createHmac('sha256', env.verificationPepper)
    .update(`${challengeId}:${code}`)
    .digest('base64')
}

export function verifierMatches(code, challengeId, storedVerifier) {
  if (typeof storedVerifier !== 'string') return false
  const candidate = Buffer.from(codeVerifier(code, challengeId), 'base64')
  const stored = Buffer.from(storedVerifier, 'base64')
  if (candidate.length !== stored.length) return false
  return timingSafeEqual(candidate, stored)
}

export function generateOpaqueToken() {
  return randomBytes(32).toString('base64url')
}

export function hashToken(token) {
  return createHmac('sha256', env.sessionPepper).update(token).digest('base64')
}
