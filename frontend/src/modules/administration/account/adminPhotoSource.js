// The account API returns a relative, authenticated photo endpoint. Keep its
// origin aligned with apiClient when the API is hosted separately from the UI.
export function adminPhotoSource(profile, revision = 0) {
  const path = profile?.profilePhotoUrl
  if (!path) return ''
  const origin = (import.meta.env.VITE_API_URL ?? '').trim().replace(/\/+$/, '')
  const source = /^https?:\/\//i.test(path) ? path : `${origin}${path.startsWith('/') ? '' : '/'}${path}`
  return revision ? `${source}${source.includes('?') ? '&' : '?'}v=${encodeURIComponent(revision)}` : source
}
