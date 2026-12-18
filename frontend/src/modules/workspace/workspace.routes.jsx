import { Navigate, Outlet, Route, Routes } from 'react-router-dom'
import { isOnboardingPreview } from '../onboarding-preview/previewConfig.js'
import SessionsPage from '../sessions/pages/SessionsPage.jsx'
import AccessRoutes from '../access/access.routes.jsx'
import PageHeader from './components/PageHeader.jsx'
import ComingSoon from './components/ComingSoon.jsx'
import { accountSessions } from './config/navigation.config.js'
import { useApplicationAccess } from './hooks/useApplicationAccess.js'
import { useWorkspaceNavigation } from './hooks/useWorkspaceNavigation.js'
import { useWorkspace } from './hooks/useWorkspace.js'
import PreferencesPage from './features/personalisation/PreferencesPage.jsx'
import WorkspaceLayout from './layouts/WorkspaceLayout.jsx'
import AccountPage from './pages/account/AccountPage.jsx'
import ChangePasswordPage from './pages/account/ChangePasswordPage.jsx'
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
  const { workspace } = useWorkspace()
  const apps = useApplicationAccess()
  const isAdminPreview = workspace?.accessMode === 'ADMIN_PREVIEW' || workspace?.organisation?.subscriptionExempt === true
  const available = (id === 'subscription' && isAdminPreview) || apps.some(app => app.id === id && app.canOpen)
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
  const apps = useApplicationAccess()
  const path = useWorkspaceNavigation()
  const canOpenAccess = apps.some(app => app.id === 'access' && app.canOpen)
  const availableMenuIds = [
    'homeLauncher',
    'pinnedApps',
    'appsCatalogue',
    ...(canOpenAccess ? ['accessApplications'] : []),
  ]
  const canModifyMenuLayouts = workspace?.access?.resources?.preferences !== false
  return <PreferencesPage accountPath={path('account')}
    spaceAvailable={demo || workspace.access?.resources?.spaces === true}
    availableMenuIds={availableMenuIds}
    canModifyMenuLayouts={canModifyMenuLayouts}
    demo={Boolean(demo)} />
}

function WorkspaceAccess() {
  const path = useWorkspaceNavigation()
  return <SystemApplication id="access"><AccessRoutes basePath={path('access')} /></SystemApplication>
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
          {/* Account security pages stay in the workspace; only sessions go to Access module */}
          <Route path="account/security" element={<Navigate to="access/security" replace />} />
          <Route path="account/security/password" element={<ChangePasswordPage />} />
          <Route path="account/security/sessions" element={<Navigate to="access/security/sessions" replace />} />
          <Route path="account/preferences" element={<OrganisationPreferencesPage />} />
          <Route path="account/settings" element={<SettingsPage />} />
          <Route path="account/identity/:identity" element={<AccountPage />} />
          <Route path="preferences" element={<OrganisationPreferencesPage />} />
          {!demo && !isOnboardingPreview && <Route path={accountSessions} element={<SessionsPage />} />}
          <Route path="organisation" element={<SystemApplication id="organisation"><OrganisationPage /></SystemApplication>} />
          <Route path="subscription" element={<SystemApplication id="subscription"><WorkspaceSubscriptionPage /></SystemApplication>} />
          <Route path="settings" element={<SettingsPage />} />
          {/* Access module now includes security (MFA, sessions) and audit logs */}
          <Route path="access/*" element={<WorkspaceAccess />} />
          {/* Redirect legacy security paths to Access */}
          <Route path="security/*" element={<Navigate to="access/security" replace />} />
          <Route path="*" element={<WorkspaceNotFound />} />
        </Route>
      </Route>
    </Routes>
  )
}
