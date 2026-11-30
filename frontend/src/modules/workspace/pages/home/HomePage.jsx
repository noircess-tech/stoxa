import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import BusinessApplications from './components/BusinessApplications.jsx'
import CustomiseHome from './components/CustomiseHome.jsx'
import Favourites from './components/Favourites.jsx'
import QuickCreate from './components/QuickCreate.jsx'
import SystemApplications from './components/SystemApplications.jsx'
import WelcomeSection from './components/WelcomeSection.jsx'

export default function HomePage() {
  const applications = useApplicationAccess()
  return (
    <div className="space-y-8 sm:space-y-9">
      <WelcomeSection><QuickCreate /><CustomiseHome /></WelcomeSection>
      <Favourites applications={applications} />
      <SystemApplications applications={applications.filter(app => app.type === 'system')} />
      <BusinessApplications applications={applications.filter(app => app.access === 'included')} />
    </div>
  )
}
