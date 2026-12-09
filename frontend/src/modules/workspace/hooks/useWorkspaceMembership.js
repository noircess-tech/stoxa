import { adminRoleLabels } from '../../../constants/roles.js'
import { useWorkspace } from './useWorkspace.js'

export function useWorkspaceMembership() {
  const { workspace: { organisation, access, accessMode }, memberRole, adminPreview } = useWorkspace()
  const isAdminPreview = accessMode === 'ADMIN_PREVIEW' || Boolean(adminPreview)
  const adminRoleLabel = adminPreview?.role ? (adminRoleLabels[adminPreview.role] ?? adminPreview.role) : null
  return {
    organisation: organisation.name,
    department: access?.departmentName,
    branch: access?.branchName,
    isAdminPreview,
    isInternal: organisation?.isInternal === true,
    role: access?.roleName ?? adminRoleLabel ?? (typeof memberRole === 'string' ? memberRole.toLowerCase().replaceAll('_', ' ') : null),
  }
}
