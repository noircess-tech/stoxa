import { Capacitor } from '@capacitor/core'
export const isNative = Capacitor.isNativePlatform()
export const isInstalled = () => isNative || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
