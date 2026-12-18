import { Navigate, Route, Routes } from 'react-router-dom'
import { adminPaths } from '../../constants/routePaths.js'
import { adminRoles } from '../../constants/roles.js'
import PlatformAdminLayout from '../../layouts/PlatformAdminLayout.jsx'
import PlatformAdminRoute from '../../routes/PlatformAdminRoute.jsx'
import AdminAuthLayout from '../../layouts/AdminAuthLayout.jsx'
import { AdminAuthProvider } from '../admin-authentication/context/AdminAuthContext.jsx'
import AdminLoginPage from '../admin-authentication/pages/AdminLoginPage.jsx'
import AdminActivationPage from '../admin-authentication/pages/AdminActivationPage.jsx'
import AdminAccountSetupPage from '../admin-authentication/pages/AdminAccountSetupPage.jsx'
import AdminForgotPasswordPage from '../admin-authentication/pages/AdminForgotPasswordPage.jsx'
import AdminVerifyRecoveryPage from '../admin-authentication/pages/AdminVerifyRecoveryPage.jsx'
import AdminResetPasswordPage from '../admin-authentication/pages/AdminResetPasswordPage.jsx'
import PageHeader from '../workspace/components/PageHeader.jsx'
import AdminHomePage from './pages/AdminHomePage.jsx'
import AdminSpacePage from './pages/AdminSpacePage.jsx'
import AdminAccountPage from './pages/AdminAccountPage.jsx'
import AdminSettingsPage from './pages/AdminSettingsPage.jsx'
import PreferencesPage from '../workspace/features/personalisation/PreferencesPage.jsx'
import AdministratorsPage from './account/administrators/AdministratorsPage.jsx'
import InviteAdministratorPage from './account/administrators/InviteAdministratorPage.jsx'
import AdministratorDetailsPage from './account/administrators/AdministratorDetailsPage.jsx'
import OrganisationAccessPage from './pages/OrganisationAccessPage.jsx'
import AdminAccessPage from './pages/AdminAccessPage.jsx'

function AdminNotFound() {
  return <PageHeader title="Page unavailable" description="This Admin Portal page does not exist. Use the dock to return Home or Account." />
}

function AdminPortalRoutes() {
  return (
    <Routes>
      <Route element={<AdminAuthLayout />}>
        <Route path="login" element={<AdminLoginPage />} />
        <Route path="activate" element={<AdminActivationPage />} />
        <Route path="setup" element={<AdminAccountSetupPage />} />
        <Route path="forgot-password" element={<AdminForgotPasswordPage />} />
        <Route path="verify-recovery" element={<AdminVerifyRecoveryPage />} />
        <Route path="reset-password" element={<AdminResetPasswordPage />} />
      </Route>
      <Route element={<PlatformAdminRoute />}>
        <Route element={<PlatformAdminLayout />}>
          <Route index element={<AdminHomePage />} />
          <Route path="space" element={<AdminSpacePage />} />
          <Route path="account" element={<AdminAccountPage />} />
          <Route path="account/profile" element={<AdminAccountPage />} />
          <Route path="account/profile/:field" element={<AdminAccountPage />} />
          <Route path="account/information" element={<AdminAccountPage />} />
          <Route path="account/information/:field" element={<AdminAccountPage />} />
          <Route path="account/memberships" element={<AdminAccountPage />} />
          <Route path="account/access" element={<AdminAccountPage />} />
          <Route path="account/security" element={<AdminAccountPage />} />
          <Route path="account/security/password" element={<AdminAccountPage />} />
          <Route path="account/identity/:identity" element={<AdminAccountPage />} />
          <Route path="account/preferences" element={<PreferencesPage accountPath={adminPaths.account} availableMenuIds={['homeLauncher', 'pinnedApps', 'accessApplications']} />} />
          <Route path="account/settings" element={<AdminSettingsPage />} />
          <Route path="preferences" element={<PreferencesPage accountPath={adminPaths.account} availableMenuIds={['homeLauncher', 'pinnedApps', 'accessApplications']} />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="organisations/:organisationId/access" element={<OrganisationAccessPage />} />
          <Route path="access/*" element={<AdminAccessPage />} />
          <Route element={<PlatformAdminRoute requiredRoles={[adminRoles.SUPER_ADMIN]} />}>
            <Route path="account/administrators" element={<AdministratorsPage />} />
            <Route path="account/administrators/invite" element={<InviteAdministratorPage />} />
            <Route path="account/administrators/:adminId" element={<AdministratorDetailsPage />} />
          </Route>
          <Route path="*" element={<AdminNotFound />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={adminPaths.home} replace />} />
    </Routes>
  )
}

export default function AdminPortal() {
  return <AdminAuthProvider><AdminPortalRoutes /></AdminAuthProvider>
}
