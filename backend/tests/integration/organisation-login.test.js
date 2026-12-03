import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { parseSignIn } from '../../src/modules/authentication/auth.validation.js'
import { verifyPassword } from '../../src/utils/password.js'
import { sessionKindFor } from '../../src/modules/authentication/session.kind.js'

/**
 * Covers what can be checked without a database: the shape of the request the
 * client sends, and the constant-time guard that stops login from revealing
 * which email addresses exist.
 *
 * The end-to-end sign-in path needs the Prisma client, so it lives with the
 * other DB-backed suites.
 */

describe('sign-in parsing', () => {
  it('accepts the pair the form sends and lower-cases the email', () => {
    const result = parseSignIn({ email: '  Owner@Example.COM ', password: 'Pa55word!' })
    assert.equal(result.ok, true)
    assert.equal(result.value.email, 'owner@example.com')
    assert.equal(result.value.password, 'Pa55word!')
  })

  /**
   * Sign-in must not re-apply signup's password rules. An account created under
   * an older rule set has to keep working, so anything non-empty is allowed
   * through to the comparison.
   */
  it('does not reject a password for being weak', () => {
    const result = parseSignIn({ email: 'owner@example.com', password: 'abc' })
    assert.equal(result.ok, true)
  })

  it('names the email field when the legacy identifier is missing', () => {
    const result = parseSignIn({ password: 'Pa55word!' })
    assert.equal(result.ok, false)
    assert.ok('email' in result.fields)
    assert.deepEqual(Object.keys(result.fields), ['email'])
  })

  it('normalizes an explicit username or email in the username field', () => {
    assert.deepEqual(parseSignIn({ username: ' Store.Owner ', password: 'abc' }).value, { username: 'store.owner', password: 'abc' })
    assert.deepEqual(parseSignIn({ username: 'OWNER@Example.COM', password: 'abc' }).value,
      { username: 'owner@example.com', password: 'abc' })
    assert.ok(parseSignIn({ username: 'not an identifier', password: 'abc' }).fields.username)
  })

  it('names the password field when only the password is missing', () => {
    const result = parseSignIn({ email: 'owner@example.com' })
    assert.equal(result.ok, false)
    assert.deepEqual(Object.keys(result.fields), ['password'])
  })

  it('refuses a body that is not an object', () => {
    assert.throws(() => parseSignIn(null), (error) => error.code === 'INVALID_REQUEST')
  })

  it('refuses an oversized password rather than hashing it', () => {
    assert.throws(
      () => parseSignIn({ email: 'owner@example.com', password: 'a'.repeat(129) }),
      (error) => error.code === 'INVALID_REQUEST',
    )
  })
})

describe('the constant-time guard', () => {
  /**
   * The dummy hash exists so an unknown email costs the same as a known one with
   * a wrong password. If it were malformed, verifyPassword would bail out early
   * and the timing difference would come back silently.
   */
  it('accepts the dummy hash format and runs real work against it', async () => {
    const dummy = 'scrypt$131072$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
    const started = Date.now()
    const matched = await verifyPassword('any-password', dummy)
    const elapsed = Date.now() - started

    assert.equal(matched, false)
    // scrypt at N=2^17 takes far longer than a string comparison.
    assert.ok(elapsed > 50, `expected real hashing work, took ${elapsed}ms`)
  })

  it('rejects a malformed stored hash without throwing', async () => {
    assert.equal(await verifyPassword('x', 'not-a-hash'), false)
    assert.equal(await verifyPassword('x', undefined), false)
  })
})

describe('session kind', () => {
  /**
   * The rule that decides this is easy to get backwards and the failure is
   * silent: registration only accepts a SETUP session, so issuing the wrong
   * kind leaves a verified user staring at a "Register your organisation"
   * button that 403s.
   */
  it('gives a user with no organisation a SETUP session so they can register', () => {
    assert.equal(sessionKindFor(null), 'SETUP')
  })

  it('gives a member of an organisation a full AUTHENTICATED session', () => {
    assert.equal(sessionKindFor({ role: 'OWNER', organisation: { id: 'org_1' } }), 'AUTHENTICATED')
  })

  it('treats every role the same once a membership exists', () => {
    for (const role of ['OWNER', 'ADMIN', 'MANAGER', 'STAFF', 'VIEWER']) {
      assert.equal(sessionKindFor({ role }), 'AUTHENTICATED', `${role} should be a full session`)
    }
  })
})
