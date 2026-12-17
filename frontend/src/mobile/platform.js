// Capacitor is a native module unavailable in standard web builds. When running
// inside a Capacitor webview it is exposed on window.Capacitor; otherwise we fall
// back to the standalone/PWA checks in isInstalled(). Avoiding a static import
// keeps the web build resolvable without the native package installed.
let Capacitor
if (typeof window !== 'undefined' && window.Capacitor) {
  Capacitor = window.Capacitor
}
export const isNative = Capacitor?.isNativePlatform?.() ?? false
export const isInstalled = () => isNative || window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true

// Native, installed PWA, and explicitly built mobile web assets share the same entry UI.
export const isMobileExperience = () => isInstalled() || import.meta.env.VITE_MOBILE_BUILD === 'true'
