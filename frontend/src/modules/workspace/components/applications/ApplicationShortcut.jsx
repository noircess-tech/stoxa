import { Link } from 'react-router-dom'
import { Pin } from 'lucide-react'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { availability } from '../../utils/applicationAccess.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'
import ApplicationIcon from './ApplicationIcon.jsx'

export default function ApplicationShortcut({ app, pinned, layoutMode = 'grid' }) {
  const path = useWorkspaceNavigation()
  const { preferences, toggleFavourite, moveFavourite } = usePersonalisation()
  const favourite = preferences.favourites.includes(app.id)
  const state = availability[app.access]
  const isList = layoutMode === 'list'
  const iconSize = isList ? 'small' : preferences.iconSize === 'regular' && pinned ? 'pinned' : preferences.iconSize
  const content = (
    <>
      <ApplicationIcon app={app} size={iconSize} />
      <div className="min-w-0">
        <h3 className={`leading-snug font-medium wrap-anywhere text-heading ${pinned && !isList ? 'text-[1.05rem]' : 'text-[.95rem]'}`}>{app.name}</h3>
        {!app.canOpen && <p className="mt-1 inline-flex items-center gap-1 text-xs">
          <WorkspaceIcon name="lock" className="size-3 shrink-0" />{state.label}
        </p>}
      </div>
    </>
  )
  const slot = 'flex h-full min-w-0 items-center gap-3 rounded-card pr-12 focus-visible:outline-2 focus-visible:outline-accent ' +
    (isList ? 'min-h-16 px-3.5 py-2.5' : pinned ? 'min-h-25 px-3 py-3' : 'min-h-21 px-3 py-3')
  return (
    <article className="workspace-app-card relative h-full min-w-0 rounded-card" draggable={pinned}
      onDragStart={pinned ? event => {
        event.dataTransfer.effectAllowed = 'move'
        event.dataTransfer.setData('application/x-stoxa-pin', app.id)
      } : undefined}>
      {app.canOpen ? (
        <Link className={slot} to={path(app.path)} draggable={false}
          aria-label={'Open ' + app.name + (app.access === 'included' ? ' introduction' : '')}>
          {content}
        </Link>
      ) : <div className={slot}>{content}</div>}
      {app.canOpen && <button type="button" className="absolute top-0.5 right-0.5 grid size-11 cursor-pointer place-items-center rounded-control text-body hover:bg-panel hover:text-heading focus-visible:outline-2 focus-visible:outline-accent"
        aria-pressed={favourite} aria-label={'Pin ' + app.name} onClick={() => toggleFavourite(app.id)}
        aria-keyshortcuts={pinned ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
        aria-describedby={pinned ? 'pinned-app-reorder-instructions' : undefined}
        onKeyDown={pinned ? event => {
          if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
          event.preventDefault()
          moveFavourite(app.id, event.key === 'ArrowLeft' ? -1 : 1)
        } : undefined}
        title={favourite ? 'Unpin ' + app.name : 'Pin ' + app.name}>
        <Pin size={16} strokeWidth={1.5} fill={favourite ? 'currentColor' : 'none'} aria-hidden="true" />
      </button>}
    </article>
  )
}
