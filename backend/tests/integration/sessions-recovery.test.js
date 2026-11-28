import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  parseRecoveryRequest,
  parseRecoveryResend,
  parseRecoveryVerify,
  parseRecoveryComplete,
} from '../../src/modules/password-recovery/recovery.validation.js'

/**
 * Request parsing for password recovery.
 *
 * The full flow needs a database, so it lives with the other DB-backed suites.
 * What is checked here is the shape of each request and the rule that a reset
 * cannot install a password signup would have rejected.
 */

describe('recovery: request', () => {
  it('normalises the address the same way sign-in does', () => {
    const result = parseRecoveryRequest({ email: '  Owner@Example.COM ' })
    assert.equal(result.ok, true)
    assert.equal(result.value.email, 'owner@example.com')
  })

  it('names the field when the address is not usable', () => {
    assert.throws(() => {
      const r = parseRecoveryRequest({ email: 'not-an-email' })
      if (!r.ok) throw Object.assign(new Error('bad'), { details: r.fields })
    }, (error) => 'email' in error.details)
  })
})

describe('recovery: verify', () => {
  it('accepts six digits', () => {
    const result = parseRecoveryVerify({ challengeId: 'abc', code: '123456' })
    assert.equal(result.ok, true)
  })

  it('rejects a short, long or non-numeric code with the field named', () => {
    for (const code of ['12345', '1234567', 'abcdef', '']) {
      const result = parseRecoveryVerify({ challengeId: 'abc', code })
      assert.equal(result.ok, false, `${code} should be rejected`)
      assert.ok('code' in result.fields)
    }
  })

  it('requires a challenge id', () => {
    assert.throws(() => parseRecoveryVerify({ code: '123456' }),
      (error) => error.code === 'INVALID_REQUEST')
  })
})

describe('recovery: complete', () => {
  const token = 'a'.repeat(43)

  /**
   * A reset must not become a way to install a password weaker than signup
   * would accept for the same account.
   */
  it('applies the signup password rules', () => {
    for (const password of ['short1!', 'alllowercase1!', 'NOLOWERCASE1!', 'NoNumberHere!', 'NoSymbol1234']) {
      const result = parseRecoveryComplete({ resetToken: token, password })
      assert.equal(result.ok, false, `${password} should be rejected`)
      assert.ok('password' in result.fields)
    }
  })

  it('accepts a password that meets them', () => {
    const result = parseRecoveryComplete({ resetToken: token, password: 'GoodPass1!' })
    assert.equal(result.ok, true)
  })

  it('requires a reset token', () => {
    assert.throws(() => parseRecoveryComplete({ password: 'GoodPass1!' }),
      (error) => error.code === 'INVALID_REQUEST')
  })
})

describe('recovery: resend', () => {
  it('requires a challenge id', () => {
    assert.throws(() => parseRecoveryResend({}), (error) => error.code === 'INVALID_REQUEST')
    assert.equal(parseRecoveryResend({ challengeId: 'abc' }).ok, true)
  })
})
