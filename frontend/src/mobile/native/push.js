import { PushNotifications } from '@capacitor/push-notifications'
import { isNative } from '../platform.js'
export async function registerPush({ onToken, onError, onNotification, onAction }) {
  if (!isNative) return null
  if (typeof onToken !== 'function') throw new TypeError('A device registration handler is required.')
  let permission = await PushNotifications.checkPermissions()
  if (permission.receive === 'prompt' || permission.receive === 'prompt-with-rationale') permission = await PushNotifications.requestPermissions()
  if (permission.receive !== 'granted') return null
  const handles = []
  try {
    handles.push(await PushNotifications.addListener('registration', token => Promise.resolve().then(() => onToken(token.value)).catch(error => onError?.(error))))
    handles.push(await PushNotifications.addListener('registrationError', error => onError?.(error)))
    handles.push(await PushNotifications.addListener('pushNotificationReceived', notification => onNotification?.(notification)))
    handles.push(await PushNotifications.addListener('pushNotificationActionPerformed', action => onAction?.(action)))
    await PushNotifications.register()
    return async () => { await Promise.all(handles.map(handle => handle.remove())) }
  } catch (error) { await Promise.allSettled(handles.map(handle => handle.remove())); throw error }
}
export async function unregisterPush() {
  if (isNative) await PushNotifications.unregister()
}
