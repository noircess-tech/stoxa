import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isOnboardingPreview } from '../onboarding-preview/previewConfig.js'
import SessionsPage from '../sessions/pages/SessionsPage.jsx'
import AccessRoutes from '../access/access.routes.jsx'
import SecurityRoutes from '../security/security.routes.jsx'
import PageHeader from './components/PageHeader.jsx'
import ComingSoon from './components/ComingSoon.jsx'
import { accountSessions } from './config/navigation.config.js'
import { useApplicationAccess } from './hooks/useApplicationAccess.js'
import { useWorkspaceNavigation } from './hooks/useWorkspaceNavigation.js'
import { useWorkspace } from './hooks/useWorkspace.js'
import PreferencesPage from './features/personalisation/PreferencesPage.jsx'
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx'
import AccountPage from './pages/account/AccountPage.jsx'
import ApplicationPage from './pages/apps/ApplicationPage.jsx'
import AppsPage from './pages/apps/AppsPage.jsx'
import HomePage from './pages/home/HomePage.jsx'
import MyWorkPage from './pages/my-work/MyWorkPage.jsx'
import OrganisationPage from './pages/organisation/OrganisationPage.jsx'
import SettingsPage from './pages/settings/SettingsPage.jsx'
import SpacesPage from './pages/spaces/SpacesPage.jsx'
import WorkspaceSubscriptionPage from './pages/subscription/WorkspaceSubscriptionPage.jsx'
import WorkspaceGuard from './WorkspaceGuard.jsx'

function WorkspaceRedirect({ destination }) {
  const path = useWorkspaceNavigation()
  return <Navigate replace to={path(destination)} />
}

function SystemApplication({ id, children }) {
  const available = useApplicationAccess().some(app => app.id === id && app.canOpen)
  return available ? children : <PageHeader title="Application unavailable" description="Open an application assigned to your account from Home." />
}

function WorkspaceNotFound() {
  return (
    <div className="space-y-7">
      <PageHeader title="Workspace page unavailable" />
      <ComingSoon title="Open your workspace home" description="Use the dock to find the page you’re looking for." />
    </div>
  )
}

function OrganisationPreferencesPage() {
  const { workspace, demo } = useWorkspace()
  const path = useWorkspaceNavigation()
  return <PreferencesPage accountPath={path('account')}
    spaceAvailable={demo || workspace.access?.resources?.spaces === true} demo={Boolean(demo)} />
}

function WorkspaceAccess() {
  const path = useWorkspaceNavigation()
  return <SystemApplication id="access"><AccessRoutes basePath={path('access')} /></SystemApplication>
}

function WorkspaceSecurity() {
  const path = useWorkspaceNavigation()
  return <SystemApplication id="security"><SecurityRoutes basePath={path('security')} /></SystemApplication>
}

export default function OrganisationWorkspace({ demo = false, toolbar } = {}) {
  return (
    <Routes>
      <Route element={demo ? <Outlet /> : <WorkspaceGuard />}>
        <Route element={<WorkspaceLayout toolbar={toolbar} />}>
          <Route index element={<HomePage />} />
          <Route path="work" element={<MyWorkPage />} />
          <Route path="space" element={<SpacesPage />} />
          <Route path="my-work" element={<WorkspaceRedirect destination="work" />} />
          <Route path="spaces" element={<WorkspaceRedirect destination="space" />} />
          <Route path="flow" element={<WorkspaceRedirect destination="apps/flow" />} />
          <Route path="insight" element={<WorkspaceRedirect destination="apps/insight" />} />
          <Route path="apps" element={<AppsPage />} />
          <Route path="apps/:appId" element={<ApplicationPage />} />
          <Route path="account" element={<AccountPage />} />
          <Route path="account/profile" element={<AccountPage />} />
          <Route path="account/profile/:field" element={<AccountPage />} />
          <Route path="account/information" element={<AccountPage />} />
          <Route path="account/information/:field" element={<AccountPage />} />
          <Route path="account/memberships" element={<AccountPage />} />
          <Route path="account/memberships/:membershipId" element={<AccountPage />} />
          <Route path="account/security" element={<AccountPage />} />
          <Route path="account/security/password" element={<AccountPage />} />
          <Route path="account/preferences" element={<OrganisationPreferencesPage />} />
          <Route path="account/settings" element={<SettingsPage />} />
          {!demo && !isOnboardingPreview && <Route path="account/security/sessions" element={<SessionsPage />} />}
          <Route path="account/identity/:identity" element={<AccountPage />} />
          <Route path="preferences" element={<OrganisationPreferencesPage />} />
          {!demo && !isOnboardingPreview && <Route path={accountSessions} element={<SessionsPage />} />}
          <Route path="organisation" element={<SystemApplication id="organisation"><OrganisationPage /></SystemApplication>} />
          <Route path="subscription" element={<SystemApplication id="subscription"><WorkspaceSubscriptionPage /></SystemApplication>} />
          <Route path="settings" element={<SettingsPage />} />
          <Route path="access/*" element={<WorkspaceAccess />} />
          <Route path="security/*" element={<WorkspaceSecurity />} />
          <Route path="*" element={<WorkspaceNotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
