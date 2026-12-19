import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessFilters from '../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { usePagination } from '../../hooks/usePagination.js'
import { useRoles } from '../../hooks/useRoles.js'
import { accessStatuses, scopeTypes } from '../../utils/accessConstants.js'
import { titleCase } from '../../utils/accessFormatters.js'

export default function RolesPage({ basePath = '' }) {
  const { items, loading, error, refresh } = useRoles()
  const [query, setQuery] = useState('')
  const [scopeFilter, setScopeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const stats = useMemo(() => {
    const orgScoped = items.filter(r => String(r.scopeType || '').toUpperCase() === 'ORGANISATION').length
    const active = items.filter(r => String(r.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length
    const grants = items.reduce(
      (sum, role) => sum + (Array.isArray(role.permissions) ? role.permissions.length : role.permissionCount || 0),
      0
    )
    return [
      { label: 'Roles', value: items.length },
      { label: 'Active', value: active },
      { label: 'Organisation-wide', value: orgScoped },
      { label: 'Permission grants', value: grants },
    ]
  }, [items])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      const scope = String(item.scopeType || '').toUpperCase()
      const status = String(item.status || 'ACTIVE').toUpperCase()
      if (scopeFilter && scope !== scopeFilter) return false
      if (statusFilter && status !== statusFilter) return false
      if (!q) return true
      return [item.name, item.description, item.scopeType].some(value =>
        String(value || '').toLowerCase().includes(q)
      )
    })
  }, [items, query, scopeFilter, statusFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  const handleReset = () => {
    setQuery('')
    setScopeFilter('')
    setStatusFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Roles' },
        ]}
        title="Roles"
        description="Define reusable access roles and permission boundaries across your organisation."
        action={<Button to="create">Create role</Button>}
      />

      {!loading && !error && (
        <AccessOverviewCard title="Roles summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="Role directory"
        description="Review scopes, granted permissions, and role status."
        footer={
          !loading && !error && filteredRows.length > 0 ? (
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
        <AccessFilters
          query={query}
          onQueryChange={value => { setQuery(value); resetPage() }}
          searchLabel="Search roles"
          totalCount={items.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'role-scope',
              label: 'Filter by scope',
              value: scopeFilter,
              onChange: value => { setScopeFilter(value); resetPage() },
              options: [
                { value: '', label: 'All scopes' },
                ...scopeTypes.map(scope => ({ value: scope, label: titleCase(scope) })),
              ],
            },
            {
              id: 'role-status',
              label: 'Filter by status',
              value: statusFilter,
              onChange: value => { setStatusFilter(value); resetPage() },
              options: [
                { value: '', label: 'All statuses' },
                { value: 'ACTIVE', label: 'Active' },
                { value: 'INACTIVE', label: 'Inactive' },
              ],
            },
          ]}
        />

        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && filteredRows.length === 0}
          emptyTitle="No roles found"
          emptyDescription={items.length ? 'Try adjusting your search or filter selections.' : 'Create a role to group permissions.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Roles"
            getKey={row => row.id}
            records={pageItems}
            columns={[
              {
                key: 'name',
                label: 'Role',
                render: row => (
                  <div>
                    <div className="font-medium text-heading">{row.name}</div>
                    <div className="text-xs text-body">{row.description || 'No description'}</div>
                  </div>
                ),
              },
              { key: 'scopeType', label: 'Scope', render: row => titleCase(row.scopeType) },
              {
                key: 'permissions',
                label: 'Permissions',
                render: row => (Array.isArray(row.permissions) ? row.permissions.length : row.permissionCount ?? '—'),
              },
              {
                key: 'status',
                label: 'Status',
                render: row => {
                  const status = String(row.status || 'ACTIVE').toUpperCase()
                  return (
                    <span className={`access-badge ${status === 'ACTIVE' ? 'access-badge-active' : 'access-badge-inactive'}`}>
                      {accessStatuses[status] || status}
                    </span>
                  )
                },
              },
              {
                key: 'open',
                label: 'Actions',
                render: row => (
                  <Link
                    to={encodeURIComponent(row.id)}
                    className="text-sm font-medium text-heading hover:text-accent"
                  >
                    View
                  </Link>
                ),
              },
            ]}
          />
        )}
      </AccessSectionCard>
    </div>
  )
}
