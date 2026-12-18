import { useMemo, useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessFilters from '../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import UserDirectory from '../../components/shared/UserDirectory.jsx'
import { usePagination } from '../../hooks/usePagination.js'
import { useRoles } from '../../hooks/useRoles.js'
import { useUsers } from '../../hooks/useUsers.js'
import { accessStatuses } from '../../utils/accessConstants.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function UsersPage({ basePath = '' }) {
  const { items, loading, error, refresh } = useUsers()
  const { items: roles } = useRoles()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [roleFilter, setRoleFilter] = useState('')

  const stats = useMemo(() => {
    const active = items.filter(u => (u.status || u.membershipStatus || 'ACTIVE').toUpperCase() === 'ACTIVE').length
    const invited = items.filter(u => ['INVITED', 'PENDING'].includes((u.status || u.membershipStatus || '').toUpperCase())).length
    const suspended = items.filter(u => (u.status || u.membershipStatus || '').toUpperCase() === 'SUSPENDED').length
    return [
      { label: 'Total users', value: items.length },
      { label: 'Active', value: active },
      { label: 'Pending / Invited', value: invited },
      { label: 'Suspended', value: suspended },
    ]
  }, [items])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      const status = String(item.status || item.membershipStatus || 'ACTIVE').toUpperCase()
      const userRoleId = item.role?.id || item.roleId || ''
      const userRoleIds = Array.isArray(item.roleIds) ? item.roleIds : [userRoleId]
      if (statusFilter && status !== statusFilter) return false
      if (roleFilter && !userRoleIds.includes(roleFilter)) return false
      if (!q) return true
      return [
        formatName(item),
        item.email,
        item.username,
        item.role?.name || item.roleName,
        item.department?.name || item.departmentName,
      ].some(value => String(value || '').toLowerCase().includes(q))
    })
  }, [items, query, statusFilter, roleFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  const handleReset = () => {
    setQuery('')
    setStatusFilter('')
    setRoleFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Users' },
        ]}
        title="Users"
        description="Manage people who can access this organisation, their roles, and account status."
        action={<Button to="add">Add user</Button>}
      />

      {!loading && !error && (
        <AccessOverviewCard title="User summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="User directory"
        description="Search, filter, and inspect organisation members."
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
          searchLabel="Search users"
          totalCount={items.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'status',
              label: 'Filter by status',
              value: statusFilter,
              onChange: value => { setStatusFilter(value); resetPage() },
              options: [
                { value: '', label: 'All statuses' },
                ...Object.entries(accessStatuses).map(([value, label]) => ({ value, label })),
              ],
            },
            {
              id: 'role',
              label: 'Filter by role',
              value: roleFilter,
              onChange: value => { setRoleFilter(value); resetPage() },
              options: [
                { value: '', label: 'All roles' },
                ...roles.map(r => ({ value: r.id || r.roleId, label: r.name })),
              ],
            },
          ]}
        />

        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && filteredRows.length === 0}
          emptyTitle="No users found"
          emptyDescription={items.length ? 'Try adjusting your search or filter selections.' : 'Add a user to grant organisation access.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <UserDirectory users={pageItems} basePath={basePath} embedded />
        )}
      </AccessSectionCard>
    </div>
  )
}
