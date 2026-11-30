import { Link } from 'react-router-dom'
import { useAuth } from '../../../../context/AuthContext.jsx'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import SignOutButton from '../../../sessions/components/SignOutButton.jsx'
import { accountSessions } from '../../config/navigation.config.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { accountName } from '../../utils/greeting.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'

export default function AccountMenu() {
  const { state: { account } } = useAuth()
  const { setPanel } = useWorkspace()
  const workspacePath = useWorkspaceNavigation()
  const links = [
    { path: 'account', name: 'Account details', icon: 'account' },
    ...(!isOnboardingPreview ? [{ path: accountSessions, name: 'Active sessions', icon: 'continuity' }] : []),
    { path: 'settings', name: 'Settings', icon: 'settings' },
  ]

  return (
    <>
      {account && <div className="mb-3 rounded-control bg-panel/65 px-4 py-3">
        <p className="wrap-anywhere font-semibold text-heading">{accountName(account) || 'Your account'}</p>
        <p className="mt-1 text-sm wrap-anywhere">{account.email}</p>
      </div>}
      <ul className="grid gap-1">
        {links.map(({ path, name, icon }) => <li key={path}>
          <Link to={workspacePath(path)} onClick={() => setPanel(null)}
            className="flex min-h-11 items-center gap-3 rounded-control px-3 py-2 text-sm font-semibold text-heading hover:bg-panel">
            <WorkspaceIcon name={icon} className="size-5 text-accent" />{name}
          </Link>
        </li>)}
      </ul>
      {!isOnboardingPreview && <div className="mt-3 border-t border-accent/15 pt-4"><SignOutButton /></div>}
    </>
  )
}
