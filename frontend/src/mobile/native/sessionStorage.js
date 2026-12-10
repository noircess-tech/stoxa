import { registerPlugin } from '@capacitor/core'
import { isNative } from '../platform.js'
const Vault = registerPlugin('StoxaSessionVault')
let queue = Promise.resolve()
let blocked = false
let generation = 0
function serial(operation) {
 const result = queue.then(operation)
 queue = result.catch(() => {})
 return result
}
export function readNativeToken() {
 if (!isNative) return Promise.resolve(null)
 return serial(async () => {
   if (blocked) return null
   const token = (await Vault.read()).token
   if (blocked) return null
   if (token == null || token === '') return null
   if (!validNativeToken(token)) { await Vault.clear(); return null }
   return token
 })
}
export function validNativeToken(token) {
 return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token)
}
export function saveNativeToken(token) {
 if (!isNative) return Promise.resolve()
 if (!validNativeToken(token)) return Promise.reject(new Error('Invalid native session token.'))
 const expected = generation
 return serial(async () => {
   if (expected !== generation) throw new Error('Session changed before token storage.')
   await Vault.write({token})
   if (expected !== generation) { await Vault.clear(); throw new Error('Session changed during token storage.') }
   blocked = false
 })
}
export function clearNativeToken() {
 if (!isNative) return Promise.resolve()
 generation += 1
 blocked = true
 return serial(async () => { blocked = true; await Vault.clear() })
}
