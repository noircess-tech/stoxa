import { useEffect, useRef } from 'react'
import WorkspaceIcon from '../../components/WorkspaceIcon.jsx'
import ApplicationIcon from '../../components/applications/ApplicationIcon.jsx'

export default function CommandResults({ id, results, active, choose }) {
  const activeOption = useRef(null)
  useEffect(() => {
    activeOption.current?.scrollIntoView({ block: 'nearest' })
  }, [active])

  return (
    <>
      {!results.length && <p className="py-3 text-sm" role="status">No matching pages or applications.</p>}
      <ul id={id} role="listbox" aria-label="Command results" className="mt-3 max-h-[min(18rem,42dvh)] overflow-y-auto">
        {results.map((entry, index) => (
          <li key={entry.path} role="presentation">
            <button ref={active === index ? activeOption : null} type="button" role="option" tabIndex={-1}
              id={id + '-' + index} aria-selected={active === index}
              onPointerDown={event => event.preventDefault()} onClick={() => choose(entry)}
              className="flex w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2.5 text-left hover:bg-surface aria-selected:bg-panel">
              {entry.type ? <ApplicationIcon app={entry} size="small" /> : <WorkspaceIcon name={entry.icon} className="size-5 shrink-0 text-accent" />}
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold text-heading">{entry.label}</span>
                <span className="mt-0.5 block text-xs leading-relaxed">{entry.description}</span>
              </span>
              <WorkspaceIcon name="arrow" className="size-4 shrink-0 text-accent" />
            </button>
          </li>
        ))}
      </ul>
    </>
  )
}
