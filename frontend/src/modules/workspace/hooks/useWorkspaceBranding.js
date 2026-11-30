import { useWorkspace } from './useWorkspace.js'

function approvedLogo(value) {
  if (typeof value !== 'string') return null
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' && !url.username && !url.password) return url.href
  } catch {
    return null
  }
  return null
}

export function useWorkspaceBranding() {
  const { workspace: { organisation, branding } } = useWorkspace()
  const enabled = branding?.enabled === true && typeof branding.displayName === 'string' && branding.displayName.trim()
  return {
    name: enabled ? branding.displayName.trim() : 'STOXA',
    logo: (enabled && approvedLogo(branding.logoUrl)) || import.meta.env.BASE_URL + 'logo.svg',
    custom: Boolean(enabled),
    organisationName: organisation.name,
  }
}
