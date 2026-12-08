import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useDesktopWorkspace } from '../../layouts/useDesktopWorkspace.js'
import DesktopLauncher from '../../components/desktop/DesktopLauncher.jsx'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import AppsLauncher from './components/AppsLauncher.jsx'
import Favourites from './components/Favourites.jsx'
import WelcomeSection from './components/WelcomeSection.jsx'

export default function HomePage() {
  const applications = useApplicationAccess().filter(app => app.canOpen)
  const path = useWorkspaceNavigation()
  const desktop = useDesktopWorkspace()
  if (desktop) return <DesktopLauncher applications={applications.map(app => ({ ...app, to: path(app.path) }))} />
  return (
    <div className="space-y-8 sm:space-y-9">
      <WelcomeSection />
      <Favourites applications={applications} />
      <AppsLauncher applications={applications} />
    </div>
  )
}
