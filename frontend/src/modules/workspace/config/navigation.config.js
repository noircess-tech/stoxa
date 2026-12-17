export const workspaceDestinations = [
  { id: 'home', path: '', label: 'Home', icon: 'home', description: 'Your organisation’s workspace' },
  { id: 'apps', path: 'apps', label: 'Apps', icon: 'apps', description: 'Browse the application catalogue' },
  { id: 'my-work', path: 'my-work', label: 'My Work', icon: 'work', description: 'Tasks and approvals' },
  { id: 'flow', path: 'flow', label: 'Flow', icon: 'flow', description: 'Workflows and automation' },
  { id: 'insight', path: 'insight', label: 'Insight', icon: 'insight', description: 'Business intelligence and analytics' },
  { id: 'spaces', path: 'spaces', label: 'Spaces', icon: 'spaces', description: 'Team collaboration' },
]

export const accountSessions = 'account/sessions'

export const workspaceDockDestinations = [
  workspaceDestinations[0],
  { id: 'space', path: 'space', label: 'Space', icon: 'spaces', description: 'Your authorised spaces' },
  { id: 'work', path: 'work', label: 'Work', icon: 'work', description: 'Your tasks and approvals' },
  { id: 'account', path: 'account', label: 'Account', icon: 'account', description: 'Profile, appearance, and security' },
]

export const workspacePanels = {
  command: 'Search workspace',
  notifications: 'Notifications',
  account: 'Account',
}
