import { Capacitor } from '@capacitor/core'
export const isNative = Capacitor.isNativePlatform()
export const isInstalled = () => isNative || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

// Native, installed PWA, and explicitly built mobile web assets share the same entry UI.
export const isMobileExperience = () => isInstalled() || import.meta.env.VITE_MOBILE_BUILD === 'true'
