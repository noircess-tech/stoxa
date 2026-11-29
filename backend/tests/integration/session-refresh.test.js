import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'

/**
 * Refreshing a session has to re-send the cookie, not only extend the row.
 *
 * The cookie carries its own `expires`; the browser drops it on that schedule
 * whatever the database says. Extending the row alone means a user who keeps
 * working is signed out on the original expiry, while the server still has a
 * live session — the failure looks like a login problem, not a refresh one.
 *
 * These read the source because the behaviour needs a database to exercise.
 */
const source = (path) => readFile(new URL(path, import.meta.url), 'utf8')

describe('session refresh', () => {
  it('re-sends the session cookie with the new expiry', async () => {
    const controller = await source('../../src/modules/sessions/session.controller.js')

    assert.match(controller, /import \{[^}]*setSessionCookie[^}]*\}/, 'controller should import setSessionCookie')

    const refresh = controller.slice(controller.indexOf('export const refresh'))
    assert.match(refresh, /setSessionCookie\(response, request\.session\.token, expiresAt\)/,
      'refresh must set the cookie to the extended expiry')
  })

  it('reports the expiry of the row it actually updated', async () => {
    const service = await source('../../src/modules/sessions/session.service.js')

    const refresh = service.slice(service.indexOf('export async function refresh'))
    // Returning a timestamp the update did not produce would let the cookie
    // and the database disagree.
    assert.match(refresh, /return \{ expiresAt: extended\.expiresAt \}/,
      'the returned expiry should come from the updated row')
  })
})

describe('payment availability', () => {
  it('gates PesaLink on configuration, not on a hardcoded false', async () => {
    const service = await source('../../src/modules/payments/payment.service.js')

    // A hardcoded refusal means enabling PesaLink needs a code change and a
    // deploy, when it is really a merchant-account setting.
    assert.match(service, /env\.pesalinkEnabled/,
      'PesaLink should be switchable without editing code')
  })
})
