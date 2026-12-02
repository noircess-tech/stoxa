import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import AppsLauncher from './components/AppsLauncher.jsx'
import Favourites from './components/Favourites.jsx'
import WelcomeSection from './components/WelcomeSection.jsx'

export default function HomePage() {
  const applications = useApplicationAccess().filter(app => app.canOpen)
  return (
    <div className="space-y-8 sm:space-y-9">
      <WelcomeSection />
      <Favourites applications={applications} />
      <AppsLauncher applications={applications} />
    </div>
  )
}
