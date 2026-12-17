import { cloneElement, useId, useState } from 'react'

export default function Tooltip({ children, content }) {
  const id = useId()
  const [dismissed, setDismissed] = useState(false)
  const describedBy = [children.props['aria-describedby'], id].filter(Boolean).join(' ')

  return (
    <span className="group relative inline-flex"
      onMouseEnter={() => setDismissed(false)}
      onFocus={() => setDismissed(false)}
      onKeyDown={event => { if (event.key === 'Escape') setDismissed(true) }}>
      {cloneElement(children, { 'aria-describedby': describedBy })}
      <span id={id} role="tooltip"
        className={`pointer-events-none absolute top-full left-1/2 z-20 w-max max-w-52 -translate-x-1/2 pt-1 opacity-0 ${dismissed ? '' : 'group-focus-within:pointer-events-auto group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:opacity-100'}`}>
        <span className="block rounded-control border border-accent/45 bg-surface px-3 py-2 text-xs text-heading shadow-lg">
          {content}
        </span>
      </span>
    </span>
  )
}
