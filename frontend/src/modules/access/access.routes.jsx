import { Navigate, Route, Routes } from 'react-router-dom'
import AccessLayout from './components/layout/AccessLayout.jsx'
import AccessOverview from './pages/AccessOverview.jsx'
import UsersPage from './pages/users/UsersPage.jsx'
import UserDetailsPage from './pages/users/UserDetailsPage.jsx'
import AddUserPage from './pages/users/AddUserPage.jsx'
import RolesPage from './pages/roles/RolesPage.jsx'
import RoleDetailsPage from './pages/roles/RoleDetailsPage.jsx'
import CreateRolePage from './pages/roles/CreateRolePage.jsx'
import PermissionsPage from './pages/permissions/PermissionsPage.jsx'
import AssignPermissionsPage from './pages/permissions/AssignPermissionsPage.jsx'
import EffectivePermissionsPage from './pages/permissions/EffectivePermissionsPage.jsx'
import DepartmentsPage from './pages/departments/DepartmentsPage.jsx'
import DepartmentDetailsPage from './pages/departments/DepartmentDetailsPage.jsx'
import CreateDepartmentPage from './pages/departments/CreateDepartmentPage.jsx'
import BusinessUnitsPage from './pages/business-units/BusinessUnitsPage.jsx'
import BusinessUnitDetailsPage from './pages/business-units/BusinessUnitDetailsPage.jsx'
import CreateBusinessUnitPage from './pages/business-units/CreateBusinessUnitPage.jsx'
import ModulesPage from './pages/modules/ModulesPage.jsx'
import AssignModulePage from './pages/modules/AssignModulePage.jsx'
import AuditLogsPage from './pages/audit-logs/AuditLogsPage.jsx'
import SecurityOverview from './pages/security/SecurityOverview.jsx'
import SessionsPage from './pages/security/sessions/SessionsPage.jsx'
import SessionDetailsPage from './pages/security/sessions/SessionDetailsPage.jsx'
import MFAOverviewPage from './pages/security/mfa/MFAOverviewPage.jsx'
import MFAEnrollmentPage from './pages/security/mfa/MFAEnrollmentPage.jsx'
import MFARecoveryPage from './pages/security/mfa/MFARecoveryPage.jsx'
import MFAPolicyPage from './pages/security/mfa/MFAPolicyPage.jsx'

export default function AccessRoutes({ basePath }) {
  return (
    <Routes>
      <Route element={<AccessLayout basePath={basePath} />}>
        <Route index element={<AccessOverview basePath={basePath} />} />
        <Route path="users" element={<UsersPage basePath={basePath} />} />
        <Route path="users/add" element={<AddUserPage basePath={basePath} />} />
        <Route path="users/new" element={<AddUserPage basePath={basePath} />} />
        <Route path="users/:userId" element={<UserDetailsPage basePath={basePath} />} />
        <Route path="roles" element={<RolesPage basePath={basePath} />} />
        <Route path="roles/create" element={<CreateRolePage basePath={basePath} />} />
        <Route path="roles/new" element={<CreateRolePage basePath={basePath} />} />
        <Route path="roles/:roleId" element={<RoleDetailsPage basePath={basePath} />} />
        <Route path="permissions" element={<PermissionsPage basePath={basePath} />} />
        <Route path="permissions/assign" element={<AssignPermissionsPage basePath={basePath} />} />
        <Route path="permissions/effective" element={<EffectivePermissionsPage basePath={basePath} />} />
        <Route path="departments" element={<DepartmentsPage basePath={basePath} />} />
        <Route path="departments/create" element={<CreateDepartmentPage basePath={basePath} />} />
        <Route path="departments/new" element={<CreateDepartmentPage basePath={basePath} />} />
        <Route path="departments/:departmentId" element={<DepartmentDetailsPage basePath={basePath} />} />
        <Route path="business-units" element={<BusinessUnitsPage basePath={basePath} />} />
        <Route path="business-units/create" element={<CreateBusinessUnitPage basePath={basePath} />} />
        <Route path="business-units/new" element={<CreateBusinessUnitPage basePath={basePath} />} />
        <Route path="business-units/:businessUnitId" element={<BusinessUnitDetailsPage basePath={basePath} />} />
        <Route path="modules" element={<ModulesPage basePath={basePath} />} />
        <Route path="modules/assign" element={<AssignModulePage basePath={basePath} />} />
        <Route path="modules/new" element={<AssignModulePage basePath={basePath} />} />
        <Route path="audit-logs" element={<AuditLogsPage basePath={basePath} />} />
        <Route path="security" element={<SecurityOverview basePath={basePath} />} />
        <Route path="security/sessions" element={<SessionsPage basePath={basePath} />} />
        <Route path="security/sessions/:sessionId" element={<SessionDetailsPage basePath={basePath} />} />
        <Route path="security/mfa" element={<MFAOverviewPage basePath={basePath} />} />
        <Route path="security/mfa/enroll" element={<MFAEnrollmentPage basePath={basePath} />} />
        <Route path="security/mfa/recovery" element={<MFARecoveryPage basePath={basePath} />} />
        <Route path="security/mfa/policy" element={<MFAPolicyPage basePath={basePath} />} />
        <Route path="*" element={<Navigate to={basePath} replace />} />
      </Route>
    </Routes>
  )
}
