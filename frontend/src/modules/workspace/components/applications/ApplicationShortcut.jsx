import { Link } from 'react-router-dom'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { availability } from '../../utils/applicationAccess.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'
import ApplicationIcon from './ApplicationIcon.jsx'

export default function ApplicationShortcut({ app, layout }) {
  const path = useWorkspaceNavigation()
  const { preferences, toggleFavourite } = usePersonalisation()
  const favourite = preferences.favourites.includes(app.id)
  const state = availability[app.access]
  const list = layout === 'list'
  const content = (
    <>
      <ApplicationIcon app={app} size={preferences.iconSize} />
      <div className="min-w-0">
        <h3 className="text-sm leading-snug font-semibold text-heading">{app.name}</h3>
        <p className="mt-1 text-[.8rem] leading-relaxed">{app.description}</p>
        <p className={'mt-2.5 inline-flex max-w-full items-center gap-1 rounded-full px-2 py-1 text-[.65rem] leading-tight font-semibold ' + state.className}>
          {!app.canOpen && <WorkspaceIcon name="lock" className="size-3 shrink-0" />}{state.label}
        </p>
      </div>
    </>
  )
  const slot = 'grid h-full min-w-0 flex-1 items-start gap-3 rounded-card p-4 pr-12 ' +
    (list ? 'grid-cols-[auto_minmax(0,1fr)]' : 'justify-items-start content-start')
  return (
    <article className="workspace-frame relative h-full min-w-0 rounded-card">
      {app.canOpen ? (
        <Link className={slot + ' motion-safe:transition-colors hover:bg-panel/45'} to={path(app.path)}
          aria-label={'Open ' + app.name + (app.access === 'included' ? ' introduction' : '')}>
          {content}
        </Link>
      ) : <div className={slot}>{content}</div>}
      {app.canOpen && <button type="button" className="absolute top-2 right-2 grid size-10 cursor-pointer place-items-center rounded-control text-accent hover:bg-panel"
        aria-pressed={favourite} aria-label={'Favourite ' + app.name} onClick={() => toggleFavourite(app.id)}
        title={favourite ? 'Remove from favourites' : 'Add to favourites'}>
        <WorkspaceIcon name="star" className="size-[1.1rem]" filled={favourite} />
      </button>}
    </article>
  )
}
