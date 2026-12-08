import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../../../components/ui/Modal.jsx'
import { useAdminAuth } from '../../admin-authentication/context/AdminAuthContext.jsx'
import { DesktopSidebar } from '../../workspace/components/desktop/DesktopSidebar.jsx'
import { useWorkspaceText } from '../../workspace/i18n/useWorkspaceText.js'
import { accountName } from '../../workspace/utils/greeting.js'
import { adminPhotoSource } from '../account/adminPhotoSource.js'
import { getAdminDesktopApplications, getAdminDesktopModules } from '../config/adminDesktopApplications.js'
import { adminPath } from '../config/adminNavigation.js'

export default function AdminDesktopSidebar() {
  const { state } = useAdminAuth()
  const t = useWorkspaceText()
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const searchInput = useRef(null)
  const modules = getAdminDesktopModules(state)
  const apps = getAdminDesktopApplications(state)
  const results = apps.filter(app => app.name.toLowerCase().includes(query.trim().toLowerCase()))
  const searchAvailable = apps.length > 0

  useEffect(() => {
    if (!searchAvailable) return
    function shortcut(event) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
          document.querySelector('dialog[open]')) return
      event.preventDefault()
      setQuery('')
      setOpen(true)
    }
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [searchAvailable])

  return <>
    <DesktopSidebar label="Admin navigation" name={accountName(state.account)} photo={adminPhotoSource(state.account)}
      resolvePath={adminPath} hasSpace={modules.some(module => module.path === 'space')}
      search={searchAvailable ? { active: open, open: () => { setQuery(''); setOpen(true) } } : null} />
    {searchAvailable && <Modal open={open} onClose={() => setOpen(false)} title={t('search')}
      className="workspace-dialog desktop-account-dialog" initialFocusRef={searchInput}>
      <input ref={searchInput} type="search" value={query} onChange={event => setQuery(event.target.value)}
        aria-label={t('searchApps')} placeholder={t('searchApps')} className="desktop-field" />
      {results.length ? <ul className="mt-4 divide-y divide-(--workspace-divider)">
        {results.map(app => <li key={app.id}>
          {app.to ? <Link className="desktop-button" to={app.to} onClick={() => setOpen(false)}>{app.name}</Link>
            : <span className="block py-3 text-sm">{app.name} · {t('plannedApplication')}</span>}
        </li>)}
      </ul> : <p className="mt-4 text-sm" role="status">{t('noMatchingApplications')}</p>}
    </Modal>}
  </>
}
