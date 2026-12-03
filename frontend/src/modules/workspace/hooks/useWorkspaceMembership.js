import { useWorkspace } from './useWorkspace.js'

export function useWorkspaceMembership() {
  const { workspace: { organisation, access }, memberRole } = useWorkspace()
  return {
    organisation: organisation.name,
    department: access?.departmentName,
    branch: access?.branchName,
    role: access?.roleName ?? (typeof memberRole === 'string' ? memberRole.toLowerCase().replaceAll('_', ' ') : null),
  }
}
