function dateParts(date, timeZone) {
  const formatter = new Intl.DateTimeFormat('en-GB', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    ...(timeZone && timeZone !== 'auto' ? { timeZone } : {}),
  })
  return Object.fromEntries(formatter.formatToParts(date).map(part => [part.type, part.value]))
}

export function formatPersonalDate(value, preferences, { includeTime = false } = {}) {
  const date = value instanceof Date ? value : new Date(value)
  if (!Number.isFinite(date.getTime())) return ''
  const parts = dateParts(date, preferences?.timeZone)
  const format = preferences?.dateFormat ?? 'DD/MM/YYYY'
  const day = `${parts.day}/${parts.month}/${parts.year}`
  const month = `${parts.month}/${parts.day}/${parts.year}`
  const year = `${parts.year}-${parts.month}-${parts.day}`
  const dateText = format === 'YYYY-MM-DD' ? year : format === 'MM/DD/YYYY' ? month : day
  if (!includeTime) return dateText
  const hour = Number(parts.hour)
  const timeText = preferences?.timeFormat === '12h'
    ? `${String(hour % 12 || 12).padStart(2, '0')}:${parts.minute} ${hour < 12 ? 'AM' : 'PM'}`
    : `${parts.hour}:${parts.minute}`
  return `${dateText} ${timeText}`
}
