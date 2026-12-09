export const availability = {
  available: { label: 'Available', className: 'bg-panel/70 text-stoxa-indigo' },
  included: { label: 'Included · Coming soon', className: 'bg-stoxa-mist/45 text-stoxa-indigo' },
  locked: { label: 'Not in your plan', className: 'bg-surface text-body' },
  inactive: { label: 'Subscription inactive', className: 'bg-surface text-body' },
  restricted: { label: 'Access restricted', className: 'bg-surface text-body' },
}

export function applicationAccess(app, moduleCodes, subscriptionActive, { adminPreview = false } = {}) {
  if (app.type === 'system') return 'available'
  if (!subscriptionActive) return 'inactive'
  if (adminPreview && !app.moduleCode) return 'available'
  return moduleCodes.has(app.moduleCode) ? 'included' : 'locked'
}
