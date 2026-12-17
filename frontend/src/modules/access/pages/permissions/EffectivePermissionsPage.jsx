import { useState } from 'react'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import { useUsers } from '../../hooks/useUsers.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useEffectiveAccess } from '../../hooks/useEffectiveAccess.js'

export default function EffectivePermissionsPage() {
  const { items: users, loading: usersLoading, error: usersError, refresh } = useUsers()
  const { items: catalogue, loading: permsLoading, error: permsError, refresh: refreshPerms } = usePermissions()
  const [userId, setUserId] = useState('')
  const { data, loading, error } = useEffectiveAccess(userId)
  const effective = data?.permissions || data?.effectivePermissions || data?.items || []
  const codes = effective.map(item => item.code || item.permissionCode || item.id || item).filter(Boolean)
  const known = new Set(catalogue.map(item => item.code || item.permissionCode || item.id).filter(Boolean))

  return (
    <div className="space-y-6">
      <AccessHeader title="Effective permissions" description="Inspect the resulting permissions for a user based on assigned roles, module availability, and scope." />
      <div className="workspace-frame rounded-panel p-5">
        <label className="block max-w-xl">
          <span className="mb-1.5 block text-sm font-medium text-heading">User</span>
          <select value={userId} onChange={e => setUserId(e.target.value)} className="stoxa-input">
            <option value="">Select a user</option>
            {users.map(user => { const id = user.id || user.userId; const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.name || user.email || id; return <option key={id} value={id}>{name}</option> })}
          </select>
        </label>
      </div>
      <AccessPageState loading={usersLoading || permsLoading} error={usersError || permsError} onRetry={() => { refresh(); refreshPerms() }} />
      {userId && <AccessPageState loading={loading} error={error} empty={!loading && !error && codes.length === 0} emptyTitle="No effective permissions" emptyDescription="This user has no effective permissions yet, or the backend has not returned any." />}
      {userId && !loading && !error && codes.length > 0 && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Effective permissions</p><p className="mt-2 text-2xl font-semibold text-heading">{codes.length}</p></div>
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Recognised in catalogue</p><p className="mt-2 text-2xl font-semibold text-heading">{codes.filter(code => known.has(code)).length}</p></div>
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Outside loaded catalogue</p><p className="mt-2 text-2xl font-semibold text-heading">{codes.filter(code => !known.has(code)).length}</p></div>
        </div>
        <PermissionMatrix items={catalogue} selected={codes} readOnly emptyMessage="No catalogue loaded from backend." />
      </>}
      {!userId && <div className="workspace-frame rounded-panel p-5 text-sm text-body">Select a user to inspect their effective permissions.</div>}
    </div>
  )
}
