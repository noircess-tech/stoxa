import { modules } from '../../landing/data/modules.js'

export const applicationRegistry = [
  { id: 'account', path: 'account', name: 'Account', icon: 'account', description: 'Your profile and signed-in devices.', type: 'system' },
  { id: 'organisation', path: 'organisation', name: 'Organisation', icon: 'organisation', description: 'Your registered business details.', type: 'system' },
  { id: 'subscription', path: 'subscription', name: 'Subscription', icon: 'subscription', description: 'Your plan, billing and included modules.', type: 'system' },
  { id: 'settings', path: 'settings', name: 'Settings', icon: 'settings', description: 'Personalise how your workspace looks.', type: 'system' },
  ...modules.map(({ name, icon, description }) => {
    const id = name.toLowerCase().replaceAll(' ', '-')
    return { id, path: 'apps/' + id, name, icon, description, type: 'business', moduleCode: name.toUpperCase().replaceAll(' ', '_') }
  }),
]
