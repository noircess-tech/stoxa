import { BriefcaseBusiness, House, Layers3, SlidersHorizontal, X } from 'lucide-react'
import { useCallback } from 'react'
import { Link, NavLink, useLocation, useParams } from 'react-router-dom'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { accountName } from '../../utils/greeting.js'
import DesktopAvatar from './DesktopAvatar.jsx'
import ApplicationIcon from '../applications/ApplicationIcon.jsx'
import { adminPhotoSource } from '../../../administration/account/adminPhotoSource.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { globalApplicationIds } from './DesktopSidebar.jsx'

function MobileNavItem({ label, detail, icon: Icon, avatar, to, end, onClick, selected }) {
  const content = <>
    {avatar ?? <Icon className="size-5 shrink-0" strokeWidth={1.6} aria-hidden="true" />}
    <div className="min-w-0 flex-1">
      <span className="block text-sm font-medium text-heading">{label}</span>
      {detail && <span className="mt-0.5 block text-xs text-body">{detail}</span>}
    </div>
    {avatar ? null : <span className="shrink-0 text-body/60" aria-hidden="true">›</span>}
  </>
  const props = { 'aria-label': detail || label, className: 'mobile-nav-item' }
  return <li>
    {to ? (selected === undefined ? <NavLink {...props} to={to} end={end}>{content}</NavLink>
      : <Link {...props} to={to} aria-current={selected ? 'page' : undefined}>{content}</Link>)
      : <button {...props} type="button" onClick={onClick}>{content}</button>}
  </li>
}

function MobileSection({ label }) {
  return (
    <li className="mobile-nav-section" aria-hidden="true">
      <span className="mobile-nav-label">{label}</span>
    </li>
  )
}

export default function MobileNavigationDrawer({ isOpen, onClose }) {
  const { pathname } = useLocation()
  let { appId } = useParams()
  const path = useWorkspaceNavigation()
  const { workspace, account } = useWorkspace()
  const t = useWorkspaceText()
  const accountPath = path('account')
  const onAppearance = pathname === accountPath + '/preferences' || pathname === path('preferences') || (pathname === accountPath && new URLSearchParams(window.location.search).get('tab') === 'preferences')
  const accessible = useApplicationAccess()
  const activeApp = appId ? accessible.find(app => app.id === appId && app.canOpen) : null

  const globalApps = accessible.filter(app => globalApplicationIds.includes(app.id) && app.canOpen && app.id !== activeApp?.id)
  const resources = workspace.access?.resources
  const hasSpace = resources?.spaces === true
  const hasWork = resources?.work === true

  const handleClose = useCallback(() => {
    if (isOpen) onClose()
  }, [isOpen, onClose])

  const handleItemClick = useCallback(() => {
    if (isOpen) onClose()
  }, [isOpen, onClose])

  return (
    <>
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 ${isOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        aria-hidden="true"
        onClick={handleClose}
        data-open={isOpen}
      />
      <aside
        className={`fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] max-w-xs bg-canvas border-r border-accent/10 shadow-2xl flex flex-col transform transition-transform duration-300 ${isOpen ? 'translate-x-0' : '-translate-x-full'}`}
        aria-label="Navigation"
        role="navigation"
        data-open={isOpen}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 px-5 py-4 border-b border-accent/10">
          <Link to={path()} className="flex items-center gap-2" aria-label="STOXA">
            <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="" className="size-8" aria-hidden="true" />
            <span className="text-sm font-semibold tracking-tight text-heading">STOXA</span>
          </Link>
          <button type="button" onClick={handleClose} className="size-10 shrink-0 rounded-control text-body hover:text-heading hover:bg-panel/50" aria-label="Close navigation">
            <X size={18} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto px-5 py-4 space-y-2">
          <ul className="space-y-1">
            <MobileNavItem label={t('home')} icon={House} to={path()} end selected={!activeApp && pathname === path()} onClick={handleItemClick} />
            {globalApps.length > 0 && (
              <>
                <MobileSection label={t('globalApplications')} />
                {globalApps.map(app => (
                  <MobileNavItem key={app.id} label={app.name} detail={app.description}
                    avatar={<ApplicationIcon app={app} size="small" />}
                    to={path(app.path)} selected={activeApp?.id === app.id} onClick={handleItemClick} />
                ))}
              </>
            )}
            {activeApp && (
              <>
                <MobileSection label={t('activeApplication')} />
                <MobileNavItem label={activeApp.name} detail={activeApp.description}
                  avatar={<ApplicationIcon app={activeApp} size="small" />}
                  to={path(activeApp.path)} selected onClick={handleItemClick} />
              </>
            )}
            <MobileSection label={t('workspace')} />
            {hasSpace && <MobileNavItem label={t('space')} icon={Layers3} to={path('space')} selected={pathname === path('space')} onClick={handleItemClick} />}
            {hasWork && <MobileNavItem label={t('work')} icon={BriefcaseBusiness} to={path('work')} selected={pathname === path('work')} onClick={handleItemClick} />}
            <MobileNavItem label={t('settings')} icon={SlidersHorizontal} to={path('settings')} selected={onAppearance} onClick={handleItemClick} />
          </ul>
        </nav>
        <div className="flex shrink-0 border-t border-accent/10 p-4">
          <MobileNavItem label={accountName(account)} detail="Account" avatar={<DesktopAvatar name={accountName(account)} src={adminPhotoSource(account) || account?.photoUrl || account?.avatarUrl} />}
            to={accountPath} selected={!onAppearance && (pathname === accountPath || pathname.startsWith(accountPath + '/'))} onClick={handleItemClick} />
        </div>
      </aside>
    </>
  )
}
