import { Route, Routes } from 'react-router-dom'
import { isOnboardingPreview } from '../onboarding-preview/previewConfig.js'
import SessionsPage from '../sessions/pages/SessionsPage.jsx'
import PageHeader from './components/PageHeader.jsx'
import ComingSoon from './components/ComingSoon.jsx'
import { accountSessions, workspaceDestinations } from './config/navigation.config.js'
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx'
import AccountPage from './pages/account/AccountPage.jsx'
import ApplicationPage from './pages/apps/ApplicationPage.jsx'
import AppsPage from './pages/apps/AppsPage.jsx'
import FlowPage from './pages/flow/FlowPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import InsightPage from './pages/insight/InsightPage.jsx'
import MyWorkPage from './pages/my-work/MyWorkPage.jsx'
import OrganisationPage from './pages/organisation/OrganisationPage.jsx'
import SettingsPage from './pages/settings/SettingsPage.jsx'
import SpacesPage from './pages/spaces/SpacesPage.jsx'
import WorkspaceSubscriptionPage from './pages/subscription/WorkspaceSubscriptionPage.jsx'
import WorkspaceGuard from './WorkspaceGuard.jsx'

const destinationPages = { apps: AppsPage, 'my-work': MyWorkPage, flow: FlowPage, insight: InsightPage, spaces: SpacesPage }

function WorkspaceNotFound() {
  return (
    <div className="space-y-7">
      <PageHeader title="Workspace page unavailable" />
      <ComingSoon title="Open your workspace home" description="Use the dock to find the page you’re looking for." />
    </div>
  )
}

export default function OrganisationWorkspace() {
  return (
    <Routes>
      <Route element={<WorkspaceGuard />}>
        <Route element={<WorkspaceLayout />}>
          <Route index element={<HomePage />} />
          {workspaceDestinations.filter(destination => destination.path).map(destination => {
            const Page = destinationPages[destination.id]
            return <Route key={destination.id} path={destination.path} element={<Page />} />
          })}
          <Route path="apps/:appId" element={<ApplicationPage />} />
          <Route path="account" element={<AccountPage />} />
          {!isOnboardingPreview && <Route path={accountSessions} element={<SessionsPage />} />}
          <Route path="organisation" element={<OrganisationPage />} />
          <Route path="subscription" element={<WorkspaceSubscriptionPage />} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="*" element={<WorkspaceNotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
