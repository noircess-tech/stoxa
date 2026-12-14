import { useMemo } from 'react'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useWorkspace } from '../../workspace/hooks/useWorkspace.js'

function normalise(value) { return String(value || '').trim().toUpperCase() }
function collectPermissions(source) {
  if (!source) return []
  if (Array.isArray(source)) return source
  if (Array.isArray(source.permissions)) return source.permissions
  if (Array.isArray(source.permissionCodes)) return source.permissionCodes
  if (Array.isArray(source.effectivePermissions)) return source.effectivePermissions
  if (Array.isArray(source.items)) return source.items
  return []
}

export function useAccessControl() {
  const { state } = useAuth()
  const { workspace } = useWorkspace()
  const permissionSet = useMemo(() => {
    const raw = [
      ...collectPermissions(state?.user),
      ...collectPermissions(state?.session),
      ...collectPermissions(state?.account),
      ...collectPermissions(workspace?.access),
      ...collectPermissions(workspace?.membership),
      ...collectPermissions(workspace?.permissions),
      ...collectPermissions(workspace?.effectivePermissions),
    ]
    return new Set(raw.map(item => normalise(item?.code || item?.permissionCode || item?.id || item)).filter(Boolean))
  }, [state?.user, state?.session, state?.account, workspace])

  const known = permissionSet.size > 0
  function can(permission) { if (!permission) return true; if (!known) return true; return permissionSet.has(normalise(permission)) }
  function canAny(permissions = []) { if (!permissions.length) return true; if (!known) return true; return permissions.some(can) }
  function canAll(permissions = []) { if (!permissions.length) return true; if (!known) return true; return permissions.every(can) }

  return { can, canAny, canAll, permissions: permissionSet, known }
}
export default useAccessControl
