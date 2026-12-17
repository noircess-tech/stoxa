export function formatDateTime(value) {
  if (!value) return '?'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '?'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(date)
}

export function formatName(item) {
  if (!item) return '?'
  const name = [item.firstName, item.lastName].filter(Boolean).join(' ').trim()
  return name || item.name || item.email || item.username || '?'
}

export function titleCase(value) {
  return String(value || '')
    .toLowerCase()
    .replace(/[_-]+/g, ' ')
    .replace(/\b\w/g, char => char.toUpperCase())
    .trim() || '?'
}

export function listSummary(items, key = 'name') {
  if (!Array.isArray(items) || items.length === 0) return 'None'
  return items.map(item => (typeof item === 'string' ? item : item?.[key] || item?.label || item?.id)).filter(Boolean).join(', ') || 'None'
}
