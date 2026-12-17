import { BriefcaseBusiness, House, Layers3, PanelLeftClose, PanelLeftOpen, SlidersHorizontal } from 'lucide-react'
import { Link, NavLink, useLocation, useParams } from 'react-router-dom'
import { usePersonalisation } from '../../features/personalisation/usePersonalisation.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'
import { accountName } from '../../utils/greeting.js'
import DesktopAvatar from './DesktopAvatar.jsx'
import ApplicationIcon from '../applications/ApplicationIcon.jsx'
import { adminPhotoSource } from '../../../administration/account/adminPhotoSource.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'

// Platform applications that remain accessible from every application context.
export const globalApplicationIds = Object.freeze(['flow', 'spaces', 'insight', 'access'])

function SidebarItem({ label, detail, icon: Icon, avatar, to, end, onClick, expanded, control = false, current }) {
  const content = <>
    {avatar ?? <Icon className="desktop-sidebar-icon" size={22} strokeWidth={1.6} aria-hidden="true" />}
    <span className="desktop-sidebar-label">{label}</span>
    <span className="desktop-sidebar-tooltip" aria-hidden="true">{detail || label}</span>
  </>
  const props = { 'aria-label': detail || label, className: 'desktop-sidebar-item' }
  return <li>
    {to ? (current === undefined ? <NavLink {...props} to={to} end={end}>{content}</NavLink>
      : <Link {...props} to={to} aria-current={current ? 'page' : undefined}>{content}</Link>)
      : <button {...props} type="button" onClick={onClick} aria-expanded={expanded}
        aria-haspopup={control ? undefined : 'dialog'}>{content}</button>}
  </li>
}

function SectionHeader({ label }) {
  return (
    <li className="desktop-sidebar-section" aria-hidden="true">
      <span className="desktop-sidebar-label">{label}</span>
    </li>
  )
}

export function DesktopSidebar({ resolvePath, label, name, photo, hasSpace, hasWork }) {
  const { preferences, setPreference, saveError } = usePersonalisation()
  const t = useWorkspaceText()
  const expanded = preferences.desktopSidebarExpanded
  const { pathname, search: query } = useLocation()
  let { appId } = useParams()
  const accountPath = resolvePath('account')
  const onAppearance = pathname === accountPath + '/preferences' || pathname === resolvePath('preferences') || (pathname === accountPath && new URLSearchParams(query).get('tab') === 'preferences')
  const accessible = useApplicationAccess()
  const activeApp = appId ? accessible.find(app => app.id === appId && app.canOpen) : null

  const globalApps = accessible.filter(app =>
    globalApplicationIds.includes(app.id) && app.canOpen && app.id !== activeApp?.id)

  return (
    <aside className="desktop-sidebar" aria-label={label}>
      <nav aria-label={label} className="desktop-sidebar-nav">
        <div className="desktop-sidebar-top">
          <Link to={resolvePath()} aria-label="STOXA" className="desktop-sidebar-brand">
            <img src={import.meta.env.BASE_URL + 'logo.svg'} alt="" className="workspace-wordmark" />
          </Link>
          <ul>
            <SidebarItem label={expanded ? t('collapseSidebar') : t('expandSidebar')} icon={expanded ? PanelLeftClose : PanelLeftOpen}
              control expanded={expanded} onClick={() => setPreference('desktopSidebarExpanded', !expanded)} />
          </ul>
        </div>
        <ul className="desktop-sidebar-links">
          <SidebarItem label={t('home')} icon={House} to={resolvePath()} end current={!activeApp && pathname === resolvePath()} />

          {globalApps.length > 0 && (
            <>
              <SectionHeader label={t('globalApplications')} />
              {globalApps.map(app => (
                <SidebarItem key={app.id} label={app.name} detail={app.description}
                  avatar={<ApplicationIcon app={app} size="small" />}
                  to={resolvePath(app.path)} current={activeApp?.id === app.id} />
              ))}
            </>
          )}

          {activeApp && (
            <>
              <SectionHeader label={t('activeApplication')} />
              <SidebarItem label={activeApp.name} detail={activeApp.description}
                avatar={<ApplicationIcon app={activeApp} size="small" />}
                to={resolvePath(activeApp.path)} current />
            </>
          )}

          <SectionHeader label={t('workspace')} />
          {hasSpace && <SidebarItem label={t('space')} icon={Layers3} to={resolvePath('space')} current={pathname === resolvePath('space')} />}
          {hasWork && <SidebarItem label={t('work')} icon={BriefcaseBusiness} to={resolvePath('work')} current={pathname === resolvePath('work')} />}
          <SidebarItem label={t('settings')} icon={SlidersHorizontal} to={resolvePath('settings')} current={onAppearance} />
        </ul>
        <ul className="desktop-sidebar-bottom">
          <SidebarItem label={t('account')} detail={t('openAccount')} avatar={<DesktopAvatar name={name} src={photo} />}
            to={accountPath} current={!onAppearance && (pathname === accountPath || pathname.startsWith(accountPath + '/'))} />
        </ul>
      </nav>
      {saveError && <span className="sr-only" role="status">{saveError}</span>}
    </aside>
  )
}

export default function OrganisationDesktopSidebar() {
  const { workspace, account, demo, panel, setPanel } = useWorkspace()
  const path = useWorkspaceNavigation()
  const t = useWorkspaceText()
  const resources = workspace.access?.resources
  const unread = workspace.notifications?.unreadCount
  const notification = resources?.notifications === false ? null : {
    label: unread > 0 ? t('notifications') + ', ' + unread + ' ' + t('unread') : undefined,
    open: () => setPanel('notifications'), active: panel === 'notifications',
  }
  return (
    <DesktopSidebar label="Workspace navigation" resolvePath={path}
      name={accountName(account)} photo={adminPhotoSource(account) || account?.photoUrl || account?.avatarUrl}
      hasSpace={demo || resources?.spaces === true} hasWork={demo || resources?.work === true}
      search={{ open: () => setPanel('command'), active: panel === 'command' }}
      notifications={notification} />
  )
}
