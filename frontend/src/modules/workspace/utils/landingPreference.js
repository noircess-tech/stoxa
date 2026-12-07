import { readWorkspacePreferences } from '../features/personalisation/usePersonalisation.js'

function lastVisitKey(storageKey) {
  return `${storageKey}:last-visited`
}

function withinWorkspace(pathname, homePath) {
  return pathname === homePath || pathname.startsWith(`${homePath}/`)
}

function isAdminAuthPath(pathname) {
  return /^\/admin\/(?:login|activate|setup|forgot-password|verify-recovery|reset-password)(?:\/|$)/.test(pathname)
}

export function rememberWorkspaceVisit(storageKey, pathname, homePath) {
  if (!storageKey || !withinWorkspace(pathname, homePath) || isAdminAuthPath(pathname)) return
  try {
    localStorage.setItem(lastVisitKey(storageKey), pathname)
  } catch {
    // The workspace remains navigable when browser storage is unavailable.
  }
}

export function preferredWorkspaceLanding(storageKey, homePath, { spaceAllowed = true } = {}) {
  if (!storageKey) return homePath
  const preference = readWorkspacePreferences(storageKey).defaultLanding
  if (preference === 'space') return spaceAllowed ? `${homePath}/space` : homePath
  if (preference !== 'last') return homePath
  try {
    const pathname = localStorage.getItem(lastVisitKey(storageKey))
    return pathname && withinWorkspace(pathname, homePath) && !isAdminAuthPath(pathname)
      ? pathname : homePath
  } catch {
    return homePath
  }
}
