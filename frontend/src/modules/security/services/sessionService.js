import { isDemoModeActive } from '../../interactive-demo/demoMode.js'
import {
  getDemoSession,
  listDemoSessions,
  revokeDemoSession,
  signOutDemoSession,
} from '../../interactive-demo/services/demoSecurityService.js'
import { listOwnerSessions, revokeOwnerSession, signOutOwner } from '../../sessions/services/sessionApi.js'

export async function listSessions({ signal } = {}) {
  if (isDemoModeActive()) return listDemoSessions()
  return listOwnerSessions(signal)
}

export async function getSession(id, { signal } = {}) {
  if (isDemoModeActive()) return getDemoSession(id)
  const sessions = await listOwnerSessions(signal)
  const found = (Array.isArray(sessions) ? sessions : []).find(item => item.id === id)
  if (!found) throw new Error('This session could not be found.')
  return { session: found }
}

export async function revokeSession(id, { csrfToken, signal } = {}) {
  if (isDemoModeActive()) return revokeDemoSession(id)
  return revokeOwnerSession(id, csrfToken, signal)
}

export async function signOutCurrentSession({ csrfToken, signal } = {}) {
  if (isDemoModeActive()) return signOutDemoSession()
  return signOutOwner(csrfToken, signal)
}
