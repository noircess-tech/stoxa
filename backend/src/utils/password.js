import { scrypt, randomBytes, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const scryptAsync = promisify(scrypt)

// OWASP-recommended scrypt parameters (N=2^17, r=8, p=1).
// Memory cost is ~128 MiB per hash, which is the point: it makes offline
// cracking expensive. Node's default maxmem is too small, so raise it.
const COST = 2 ** 17
const BLOCK_SIZE = 8
const PARALLELISM = 1
const MAX_MEMORY = 256 * 1024 * 1024
const KEY_LENGTH = 32
const SALT_LENGTH = 16

/**
 * Hashes a password into a self-describing string so parameters can be
 * upgraded later without invalidating existing hashes:
 *
 *   scrypt$<N>$<r>$<p>$<salt base64>$<key base64>
 */
export async function hashPassword(password) {
  const salt = randomBytes(SALT_LENGTH)
  const derived = await scryptAsync(password.normalize('NFKC'), salt, KEY_LENGTH, {
    N: COST,
    r: BLOCK_SIZE,
    p: PARALLELISM,
    maxmem: MAX_MEMORY,
  })
  return [
    'scrypt',
    COST,
    BLOCK_SIZE,
    PARALLELISM,
    salt.toString('base64'),
    derived.toString('base64'),
  ].join('$')
}

export async function verifyPassword(password, stored) {
  if (typeof stored !== 'string') return false

  const [scheme, costText, blockText, parallelText, saltText, keyText] = stored.split('$')
  if (scheme !== 'scrypt') return false

  const salt = Buffer.from(saltText ?? '', 'base64')
  const expected = Buffer.from(keyText ?? '', 'base64')
  if (salt.length === 0 || expected.length === 0) return false

  const derived = await scryptAsync(password.normalize('NFKC'), salt, expected.length, {
    N: Number(costText),
    r: Number(blockText),
    p: Number(parallelText),
    maxmem: MAX_MEMORY,
  })

  // Constant-time comparison: lengths are equal by construction above.
  return timingSafeEqual(derived, expected)
}
