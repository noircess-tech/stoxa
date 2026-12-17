import { Building2, ChevronDown } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router-dom'
import { useAccountMemberships } from '../../hooks/useAccountMemberships.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding.js'
import { useWorkspaceNavigation, workspacePath } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspaceText } from '../../i18n/useWorkspaceText.js'

export default function DesktopOrganisationIdentity() {
  const { workspace } = useWorkspace()
  const { logo, custom, organisationName } = useWorkspaceBranding()
  const { memberships } = useAccountMemberships()
  const path = useWorkspaceNavigation()
  const t = useWorkspaceText()
  const disclosure = useRef(null)
  const otherOrganisations = memberships.filter(item =>
    item.workspaceAvailable === true && item.organisation.id !== workspace.organisation.id)
  const identity = <>
    <span className="desktop-organisation-mark">
      {custom && !logo.endsWith('/logo.svg') ? <img src={logo} alt="" referrerPolicy="no-referrer"
        onError={event => { event.currentTarget.hidden = true }} /> : null}
      <Building2 size={17} strokeWidth={1.6} aria-hidden="true" />
    </span>
    <span className="truncate">{organisationName}</span>
  </>
  return otherOrganisations.length ? <details ref={disclosure} className="desktop-disclosure"
    onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false }}
    onKeyDown={event => {
      if (event.key !== 'Escape' || !event.currentTarget.open) return
      event.currentTarget.open = false
      event.currentTarget.querySelector('summary').focus()
      event.stopPropagation()
    }}>
    <summary className="desktop-header-identity" aria-label={t('switchOrganisation') + ' · ' + organisationName}>
      {identity}<ChevronDown size={15} aria-hidden="true" />
    </summary>
    <ul className="desktop-disclosure-panel">
      {otherOrganisations.map(({ organisation }) => <li key={organisation.id}>
        <Link to={workspacePath(organisation.id)} onClick={() => { disclosure.current.open = false }}>{organisation.name}</Link>
      </li>)}
    </ul>
  </details> : <Link to={path()} className="desktop-header-identity">{identity}</Link>
}
