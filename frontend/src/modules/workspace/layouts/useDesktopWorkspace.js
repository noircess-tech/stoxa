import { useSyncExternalStore } from 'react'

// Matches the workspace's existing Tailwind lg breakpoint.
const desktopQuery = '(min-width: 64rem)'

function subscribe(notify) {
  const query = window.matchMedia(desktopQuery)
  query.addEventListener('change', notify)
  return () => query.removeEventListener('change', notify)
}

function isDesktop() {
  return window.matchMedia(desktopQuery).matches
}

export function useDesktopWorkspace() {
  return useSyncExternalStore(subscribe, isDesktop, () => false)
}
