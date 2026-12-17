import { useSyncExternalStore } from 'react'

const lightScheme = '(prefers-color-scheme: light)'

function currentSystemTheme() {
  return typeof window !== 'undefined' && window.matchMedia?.(lightScheme).matches ? 'light' : 'dark'
}

function subscribeToSystemTheme(onChange) {
  const media = window.matchMedia(lightScheme)
  media.addEventListener('change', onChange)
  return () => media.removeEventListener('change', onChange)
}

export function resolveWorkspaceTheme(theme) {
  return theme === 'system' ? currentSystemTheme() : theme
}

export function useResolvedWorkspaceTheme(theme) {
  const systemTheme = useSyncExternalStore(subscribeToSystemTheme, currentSystemTheme, () => 'dark')
  return theme === 'system' ? systemTheme : theme
}
