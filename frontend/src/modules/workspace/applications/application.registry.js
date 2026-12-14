import { modules } from '../../landing/data/modules.js'
import { workspaceDestinations } from '../config/navigation.config.js'

const platformApplications = {
  flow: ['Flow', 'Define the steps, owners, and outcomes of a repeatable business process.'],
  spaces: ['Spaces', 'Give teams a shared place to work and organise their resources.'],
  insight: ['Insights', 'Review business performance using reports and metrics from your modules.'],
}

export const publicApplications = [
  ...modules.map(({ name, icon, description }) => {
    const id = name.toLowerCase().replaceAll(' ', '-')
    return { id, path: 'apps/' + id, name, icon, description, type: 'business', moduleCode: name.toUpperCase().replaceAll(' ', '_') }
  }),
  ...Object.entries(platformApplications).map(([id, [name, description]]) => ({
    id, path: 'apps/' + id, name, icon: workspaceDestinations.find(item => item.id === id).icon,
    description, type: 'business', workspaceIcon: true,
  })),
]

export const applicationRegistry = [
  { id: 'account', path: 'account', name: 'Account', icon: 'account', description: 'Your profile and signed-in devices.', type: 'system' },
  { id: 'organisation', path: 'organisation', name: 'Organisation', icon: 'organisation', description: 'Your registered business details.', type: 'system' },
  { id: 'access', path: 'access', name: 'Access', icon: 'lock', description: 'Users, roles, permissions, and structure.', type: 'system' },
  { id: 'security', path: 'security', name: 'Security', icon: 'account', description: 'Sessions and sign-in protection.', type: 'system' },
  { id: 'subscription', path: 'subscription', name: 'Subscription', icon: 'subscription', description: 'Your plan, billing and included modules.', type: 'system' },
  { id: 'settings', path: 'settings', name: 'Settings', icon: 'settings', description: 'Personalise how your workspace looks.', type: 'system' },
  ...publicApplications,
]
