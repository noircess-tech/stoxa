import { useId } from 'react'
import { Link } from 'react-router-dom'
import { Pin } from 'lucide-react'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import ApplicationIcon from '../applications/ApplicationIcon.jsx'

const pinTransferType = 'application/x-stoxa-pin'

function LauncherGrid({ applications, pinned = false, instructions, menuId = 'homeLauncher' }) {
  const { preferences, toggleFavourite, moveFavourite } = usePersonalisation()
  const t = useWorkspaceText()
  const activeLayout = preferences.menuLayouts?.[menuId] ?? preferences.layout ?? 'grid'
  return <ul className={activeLayout === 'list' ? 'desktop-app-list' : 'desktop-app-grid'}
    data-layout={activeLayout} data-menu-id={menuId}>
    {applications.map(app => {
      const Icon = app.component
      const favourite = preferences.favourites.includes(app.id)
      const pinLabel = t(favourite ? 'unpinApplication' : 'pinApplication') + ' ' + app.name
      const shortcut = <>
        {Icon ? <span className="workspace-tile desktop-app-icon"><Icon size={28} strokeWidth={1.55} aria-hidden="true" /></span>
          : <ApplicationIcon app={app} size="launcher" />}
        <span>{app.name}</span>
      </>
      return <li key={app.id} className="desktop-app-item" draggable={pinned}
        onDragStart={pinned ? event => {
          event.dataTransfer.effectAllowed = 'move'
          event.dataTransfer.setData(pinTransferType, app.id)
        } : undefined}
        onDragOver={pinned ? event => {
          if (event.dataTransfer.types.includes(pinTransferType)) event.preventDefault()
        } : undefined}
        onDrop={pinned ? event => {
          event.preventDefault()
          const source = event.dataTransfer.getData(pinTransferType)
          if (applications.some(candidate => candidate.id === source)) moveFavourite(source, app.id)
        } : undefined}>
        {app.to ? <Link to={app.to} className="desktop-app-shortcut" draggable={false}
          aria-label={t('openApplication') + ' ' + app.name}>{shortcut}</Link>
          : <span className="desktop-app-shortcut" aria-label={app.name + ' · ' + t('plannedApplication')}
            title={t('plannedApplication')}>{shortcut}</span>}
        {app.to && <button type="button" className="desktop-app-pin" data-pinned={favourite || undefined} title={pinLabel}
          aria-label={pinLabel} onClick={() => toggleFavourite(app.id)}
          aria-describedby={pinned ? instructions : undefined}
          aria-keyshortcuts={pinned ? 'Alt+ArrowLeft Alt+ArrowRight' : undefined}
          onKeyDown={pinned ? event => {
            if (!event.altKey || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return
            event.preventDefault()
            moveFavourite(app.id, event.key === 'ArrowLeft' ? -1 : 1)
          } : undefined}>
          <Pin size={15} strokeWidth={1.65} fill={favourite ? 'currentColor' : 'none'} aria-hidden="true" />
        </button>}
      </li>
    })}
  </ul>
}

export default function DesktopLauncher({ applications }) {
  const { preferences: { favourites }, saveError } = usePersonalisation()
  const t = useWorkspaceText()
  const id = useId()
  const pinned = favourites.map(id => applications.find(app => app.id === id && app.to)).filter(Boolean)
  return <div className="desktop-launcher">
    {pinned.length > 0 && <section aria-labelledby={id + '-pinned'}>
      <h2 id={id + '-pinned'}>{t('pinnedApplications')}</h2>
      <p className="sr-only" id={id + '-reorder'}>{t('reorderApplications')}</p>
      <LauncherGrid applications={pinned} pinned instructions={id + '-reorder'} menuId="pinnedApps" />
    </section>}
    <section aria-labelledby={id + '-apps'}>
      <h2 id={id + '-apps'}>{t('applications')}</h2>
      {applications.length ? <LauncherGrid applications={applications} menuId="homeLauncher" /> : <p className="text-sm">{t('noApplications')}</p>}
      {saveError && <p role="alert" className="text-sm">{saveError}</p>}
    </section>
  </div>
}
