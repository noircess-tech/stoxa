export const adminBasePath = '/admin'

export function adminPath(destination = '') {
  return destination ? `${adminBasePath}/${destination}` : adminBasePath
}

export const adminDockDestinations = [
  { id: 'home', path: '', label: 'Home', icon: 'home', description: 'Platform administration home' },
  { id: 'space', path: 'space', label: 'Space', icon: 'spaces', description: 'Administrative collaboration' },
  { id: 'account', path: 'account', label: 'Account', icon: 'account', description: 'Your administrator account' },
]
