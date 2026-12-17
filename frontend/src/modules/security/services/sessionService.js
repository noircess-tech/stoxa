import { listOwnerSessions, revokeOwnerSession, signOutOwner } from '../../sessions/services/sessionApi.js'

export async function listSessions({ signal } = {}) {
  return listOwnerSessions(signal)
}

export async function revokeSession(id, { csrfToken, signal } = {}) {
  return revokeOwnerSession(id, csrfToken, signal)
}

export async function signOutCurrentSession({ csrfToken, signal } = {}) {
  return signOutOwner(csrfToken, signal)
}
