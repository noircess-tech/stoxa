import { registerPlugin } from '@capacitor/core'
import { isNative } from '../platform.js'
const Vault = registerPlugin('StoxaSessionVault')
export async function readNativeToken() {
  if (!isNative) return null
  return (await Vault.read()).token || null
}
export async function saveNativeToken(token) {
  if (!isNative) return
  if (typeof token !== 'string' || !token || /\s/.test(token)) throw new Error('Native session token is missing or invalid.')
  await Vault.write({ token })
}
export async function clearNativeToken() {
  if (isNative) await Vault.clear()
}
