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

export default function AccessRoutes({ basePath }) {
  return (
    <Routes>
      <Route element={<AccessLayout basePath={basePath} />}>
        <Route index element={<AccessOverview />} />
        <Route path="users" element={<UsersPage />} />
        <Route path="users/add" element={<AddUserPage />} />
        <Route path="users/new" element={<AddUserPage />} />
        <Route path="users/:userId" element={<UserDetailsPage />} />
        <Route path="roles" element={<RolesPage />} />
        <Route path="roles/create" element={<CreateRolePage />} />
        <Route path="roles/new" element={<CreateRolePage />} />
        <Route path="roles/:roleId" element={<RoleDetailsPage />} />
        <Route path="permissions" element={<PermissionsPage />} />
        <Route path="permissions/assign" element={<AssignPermissionsPage />} />
        <Route path="permissions/effective" element={<EffectivePermissionsPage />} />
        <Route path="departments" element={<DepartmentsPage />} />
        <Route path="departments/create" element={<CreateDepartmentPage />} />
        <Route path="departments/new" element={<CreateDepartmentPage />} />
        <Route path="departments/:departmentId" element={<DepartmentDetailsPage />} />
        <Route path="business-units" element={<BusinessUnitsPage />} />
        <Route path="business-units/create" element={<CreateBusinessUnitPage />} />
        <Route path="business-units/new" element={<CreateBusinessUnitPage />} />
        <Route path="business-units/:businessUnitId" element={<BusinessUnitDetailsPage />} />
        <Route path="modules" element={<ModulesPage />} />
        <Route path="modules/assign" element={<AssignModulePage />} />
        <Route path="modules/new" element={<AssignModulePage />} />
        <Route path="*" element={<Navigate to={basePath} replace />} />
      </Route>
    </Routes>
  )
}
