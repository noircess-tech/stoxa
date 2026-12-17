import { useMemo, useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import { usePermissions } from '../../hooks/usePermissions.js'

export default function PermissionsPage() {
  const { items, loading, error, refresh } = usePermissions()
  const [mode, setMode] = useState('catalogue')
  const permissions = useMemo(() => (Array.isArray(items) ? items : []), [items])
  const selected = useMemo(() => permissions.map(item => item.code || item.permissionCode || item.id).filter(Boolean), [permissions])

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Permissions"
        description="View the STOXA centrally defined permission catalogue/matrix and configure role assignments for your organisation."
        action={<div className="flex flex-wrap gap-3"><Button to="assign">Assign / revoke</Button><Button variant="outline" to="effective">Effective access</Button></div>}
      />

      <AccessPageState
        loading={loading}
        error={error}
        onRetry={refresh}
        empty={!loading && !error && permissions.length === 0}
        emptyTitle="No permissions available"
        emptyDescription="Permissions are centrally defined by STOXA and loaded from the backend. When the permission catalogue is available, it will appear here for assignment."
      />

      {!loading && !error && permissions.length > 0 && <>
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Permissions</p><p className="mt-2 text-2xl font-semibold text-heading">{permissions.length}</p></div>
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Source</p><p className="mt-2 text-base font-semibold text-heading">Backend catalogue</p></div>
          <div className="workspace-frame rounded-panel p-4"><p className="text-sm text-body">Configuration</p><p className="mt-2 text-sm text-body">Organisations can assign or revoke these permissions. They cannot create arbitrary permission codes.</p></div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button type="button" className={`public-action ${mode==='catalogue' ? 'public-action-primary' : 'public-action-outline'}`} onClick={() => setMode('catalogue')}>Catalogue matrix</button>
          <button type="button" className={`public-action ${mode==='list' ? 'public-action-primary' : 'public-action-outline'}`} onClick={() => setMode('list')}>Permission list</button>
        </div>

        {mode === 'catalogue' ? (
          <PermissionMatrix items={permissions} selected={selected} readOnly compact emptyMessage="No permissions available." />
        ) : (
          <div className="workspace-frame overflow-x-auto rounded-panel">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-surface/60 text-body"><tr><th className="px-4 py-3 font-medium">Permission</th><th className="px-4 py-3 font-medium">Module</th><th className="px-4 py-3 font-medium">Submodule</th><th className="px-4 py-3 font-medium">Resource</th><th className="px-4 py-3 font-medium">Action</th></tr></thead>
              <tbody className="divide-y divide-accent/10">
                {permissions.map(permission => {
                  const code = permission.code || permission.permissionCode || permission.id
                  const parts = String(code || '').split('.')
                  return (
                    <tr key={code}>
                      <td className="px-4 py-3 font-medium text-heading">{code}</td>
                      <td className="px-4 py-3 text-body">{permission.module || permission.category || parts[0] || '?'}</td>
                      <td className="px-4 py-3 text-body">{permission.submodule || parts[1] || '?'}</td>
                      <td className="px-4 py-3 text-body">{permission.resource || parts[2] || '?'}</td>
                      <td className="px-4 py-3 text-body">{permission.action || permission.actionLabel || parts[3] || '?'}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </>}
    </div>
  )
}
