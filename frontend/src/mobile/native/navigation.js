export function nativeBackAction({ dialogOpen, keyboardOpen, canGoBack, index, pathname }) {
  if (dialogOpen) return 'dialog'
  if (keyboardOpen) return 'keyboard'
  if (canGoBack && Number.isInteger(index) && index > 0) return 'history'
  if (/^\/(?:organisations\/[^/]+\/dashboard|workspace)(?:\/|$)/.test(pathname)) {
    const root = pathname.match(/^\/(?:organisations\/[^/]+\/dashboard|workspace)/)[0]
    if (pathname !== root) return root
    return 'stay'
  }
  if (pathname === '/welcome' || pathname === '/') return 'stay'
  if (pathname === '/auth/login') return '/welcome'
  return 'stay'
}
