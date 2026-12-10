import { registerPlugin } from '@capacitor/core'
import { isNative } from '../platform.js'
const Vault = registerPlugin('StoxaSessionVault')
let queue = Promise.resolve()
let blocked = false
function serial(operation) {
 const result = queue.then(operation)
 queue = result.catch(() => {})
 return result
}
export function readNativeToken() {
 if (!isNative) return Promise.resolve(null)
 return serial(async () => blocked ? null : (await Vault.read()).token || null)
}
export function saveNativeToken(token) {
 if (!isNative) return Promise.resolve()
 if (typeof token !== 'string' || !token || /\s/.test(token)) return Promise.reject(new Error('Invalid native session token.'))
 return serial(async () => { await Vault.write({token}); blocked = false })
}
export function clearNativeToken() {
 if (!isNative) return Promise.resolve()
 blocked = true
 return serial(async () => { blocked = true; await Vault.clear() })
}
