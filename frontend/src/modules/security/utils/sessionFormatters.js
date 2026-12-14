export function formatDateTime(value) {
  if (!value) return 'Unknown'
  const date = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(date.getTime())) return 'Unknown'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function sessionLabel(session) {
  if (session?.current) return 'Current session'
  return session?.deviceName || 'Signed-in device'
}
