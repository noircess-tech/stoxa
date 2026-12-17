import { Link, useMatch } from 'react-router-dom'
import { organisationDashboardRoute, publicPaths, workspaceDirectRoute } from '../../../../constants/routePaths.js'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspaceBranding } from '../../hooks/useWorkspaceBranding.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import ApplicationIcon from '../applications/ApplicationIcon.jsx'

export default function BrandIdentity() {
  const { name, logo, organisationName, custom } = useWorkspaceBranding()
  const workspacePath = useWorkspaceNavigation()
  const { demo } = useWorkspace()
  const orgMatch = useMatch((demo ? publicPaths.demo : organisationDashboardRoute) + '/apps/:appId')
  const directMatch = useMatch(workspaceDirectRoute + '/apps/:appId')
  const appId = orgMatch?.params.appId ?? directMatch?.params.appId
  const currentApp = useApplicationAccess().find(app => app.canOpen && app.id === appId)
  return (
    <Link to={workspacePath()} className="flex min-h-11 min-w-0 items-center gap-2 rounded-control sm:gap-3"
      aria-label={name + ' workspace home for ' + organisationName}>
      <span className={`grid h-9 w-21 shrink-0 place-items-center overflow-hidden sm:w-25 ${currentApp ? 'min-[480px]:hidden' : ''}`}>
        <img key={logo} src={logo} width={120} height={35} alt={name}
          className={`h-full w-full object-contain ${custom ? '' : 'workspace-wordmark'}`}
          referrerPolicy="no-referrer"
          onError={custom ? event => {
            const fallback = import.meta.env.BASE_URL + 'logo.svg'
            if (event.currentTarget.getAttribute('src') !== fallback) event.currentTarget.src = fallback
          } : undefined} />
      </span>
      {currentApp && (
        <span className="hidden min-w-0 items-center gap-2 text-sm font-semibold text-heading min-[480px]:flex">
          <ApplicationIcon app={currentApp} size="small" />
          <span className="truncate">{currentApp.name}</span>
        </span>
      )}
    </Link>
  )
}
