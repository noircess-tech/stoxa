import { it } from 'node:test'
import assert from 'node:assert/strict'
import { createRateLimiter } from '../../src/middleware/rateLimiter.js'

const invoke = limiter => new Promise(resolve => limiter({ ip: 'same-caller' }, {}, error => resolve(error)))
it('uses the same shared counter across independent limiter instances', async () => {
  const counters = new Map()
  const consume = async key => {
    counters.set(key, (counters.get(key) ?? 0) + 1)
    return { count: counters.get(key), resetAt: new Date(Date.now() + 60000) }
  }
  const options = { scope: 'signup', windowMs: 60000, max: 1, consume }
  assert.equal(await invoke(createRateLimiter(options)), undefined)
  assert.equal((await invoke(createRateLimiter(options))).status, 429)
  assert.equal(counters.size, 1)
  assert.match([...counters.keys()][0], /^[a-f0-9]{64}$/)
})
it('fails closed when shared storage fails', async () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, consume: async () => { throw Error('DB down') } })
  assert.equal((await invoke(limiter)).code, 'RATE_LIMIT_UNAVAILABLE')
})
