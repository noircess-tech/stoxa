import { useId, useState } from 'react'
import { adminRoleLabels } from '../../../../constants/roles.js'

export default function AdminRoleBadge({ role }) {
  const [open, setOpen] = useState(false)
  const tooltipId = useId()
  const label = adminRoleLabels[role]
  if (!label) return null

  return (
    <span className="group relative inline-flex shrink-0" onBlur={event => {
      if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false)
    }}>
      <button type="button" aria-describedby={tooltipId} aria-expanded={open}
        aria-label={`Administrator: ${label}`} onClick={() => setOpen(value => !value)}
        onKeyDown={event => { if (event.key === 'Escape') setOpen(false) }}
        className="workspace-tile flex min-h-11 cursor-pointer items-center rounded-full px-2.5 text-[11px] font-semibold tracking-wide text-heading hover:bg-(--workspace-hover) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-heading)">
        Admin
      </button>
      <span id={tooltipId} role="tooltip" className={'pointer-events-none absolute right-0 top-full z-50 mt-2 w-max max-w-48 rounded-lg border border-(--workspace-line) bg-(--color-raised) px-3 py-2 text-xs font-medium text-heading transition-opacity group-hover:opacity-100 group-focus-within:opacity-100 ' +
        (open ? 'opacity-100' : 'opacity-0')}>
        {label}
      </span>
    </span>
  )
}
