import { useMemo, useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import PermissionMatrix from '../../components/permissions/PermissionMatrix.jsx'
import AccessFilters from '../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { usePagination } from '../../hooks/usePagination.js'
import { usePermissions } from '../../hooks/usePermissions.js'
import { useRoles } from '../../hooks/useRoles.js'

export default function PermissionsPage({ basePath = '' }) {
  const { items, loading, error, refresh } = usePermissions()
  const { items: roles } = useRoles()
  const [mode, setMode] = useState('catalogue')
  const [query, setQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')

  const permissions = useMemo(() => (Array.isArray(items) ? items : []), [items])
  const selected = useMemo(
    () => permissions.map(item => item.code || item.permissionCode || item.id).filter(Boolean),
    [permissions]
  )

  const moduleNames = useMemo(
    () => [...new Set(permissions.map(p => p.module || p.category || String(p.code || '').split('.')[0]).filter(Boolean))],
    [permissions]
  )

  const stats = useMemo(
    () => [
      { label: 'Catalogue permissions', value: permissions.length },
      { label: 'Modules covered', value: moduleNames.length },
      { label: 'Organisational roles', value: roles.length },
      { label: 'Policy source', value: 'STOXA Central' },
    ],
    [permissions.length, moduleNames.length, roles.length]
  )

  const filteredTableRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return permissions.filter(permission => {
      const code = permission.code || permission.permissionCode || permission.id
      const parts = String(code || '').split('.')
      const mod = permission.module || permission.category || parts[0] || ''
      if (moduleFilter && mod !== moduleFilter) return false
      if (!q) return true
      return [code, mod, permission.submodule || parts[1], permission.resource || parts[2], permission.action || parts[3]].some(
        v => String(v || '').toLowerCase().includes(q)
      )
    })
  }, [permissions, query, moduleFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredTableRows, 10)

  const handleReset = () => {
    setQuery('')
    setModuleFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Permissions' },
        ]}
        title="Permissions"
        description="Inspect the centrally defined STOXA permission catalogue and configure role assignments for your organisation."
        action={
          <div className="flex flex-wrap gap-2.5">
            <Button to="assign">Assign / revoke</Button>
            <Button variant="outline" to="effective">Effective access</Button>
          </div>
        }
      />

      {!loading && !error && permissions.length > 0 && (
        <AccessOverviewCard title="Permissions overview" metrics={stats} />
      )}

      <AccessSectionCard
        title="STOXA permission catalogue"
        description="Organisations assign or revoke centrally managed permission codes rather than creating custom permission strings."
        actions={
          permissions.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              <Button variant={mode === 'catalogue' ? 'primary' : 'outline'} onClick={() => setMode('catalogue')}>
                Catalogue matrix
              </Button>
              <Button variant={mode === 'list' ? 'primary' : 'outline'} onClick={() => setMode('list')}>
                Permission list
              </Button>
            </div>
          ) : null
        }
        footer={
          mode === 'list' && !loading && !error && filteredTableRows.length > 0 ? (
            <AccessPagination
              page={page}
              pageSize={pageSize}
              totalItems={totalItems}
              totalPages={totalPages}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          ) : null
        }
      >
        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && permissions.length === 0}
          emptyTitle="No permissions available"
          emptyDescription="Permissions are centrally defined by STOXA and loaded from the backend. When the permission catalogue is available, it will appear here for assignment."
        />

        {!loading && !error && permissions.length > 0 && (
          mode === 'catalogue' ? (
            <PermissionMatrix items={permissions} selected={selected} readOnly compact emptyMessage="No permissions available." />
          ) : (
            <div className="space-y-4">
              <AccessFilters
                query={query}
                onQueryChange={value => { setQuery(value); resetPage() }}
                searchLabel="Search permission codes"
                totalCount={permissions.length}
                filteredCount={filteredTableRows.length}
                onReset={handleReset}
                filters={[
                  {
                    id: 'perm-module',
                    label: 'Filter by module',
                    value: moduleFilter,
                    onChange: value => { setModuleFilter(value); resetPage() },
                    options: [
                      { value: '', label: 'All modules' },
                      ...moduleNames.map(name => ({ value: name, label: name })),
                    ],
                  },
                ]}
              />

              <div className="overflow-x-auto rounded-control border border-[var(--workspace-line)]">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-surface text-heading">
                    <tr>
                      <th className="px-4 py-3 font-semibold">Permission</th>
                      <th className="px-4 py-3 font-semibold">Module</th>
                      <th className="px-4 py-3 font-semibold">Submodule</th>
                      <th className="px-4 py-3 font-semibold">Resource</th>
                      <th className="px-4 py-3 font-semibold">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--workspace-divider)]">
                    {pageItems.map(permission => {
                      const code = permission.code || permission.permissionCode || permission.id
                      const parts = String(code || '').split('.')
                      return (
                        <tr key={code}>
                          <td className="px-4 py-3 font-medium text-heading">{code}</td>
                          <td className="px-4 py-3 text-body">{permission.module || permission.category || parts[0] || '—'}</td>
                          <td className="px-4 py-3 text-body">{permission.submodule || parts[1] || '—'}</td>
                          <td className="px-4 py-3 text-body">{permission.resource || parts[2] || '—'}</td>
                          <td className="px-4 py-3 text-body">{permission.action || permission.actionLabel || parts[3] || '—'}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )
        )}
      </AccessSectionCard>
    </div>
  )
}
