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
import { useDepartments } from '../../hooks/useDepartments.js'
import { usePagination } from '../../hooks/usePagination.js'
import { accessStatuses } from '../../utils/accessConstants.js'

export default function DepartmentsPage({ basePath = '' }) {
  const { items, loading, error, refresh } = useDepartments()
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const stats = useMemo(() => {
    const active = items.filter(d => String(d.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length
    const withManager = items.filter(d => Boolean(d.manager?.id || d.managerUserId || d.managerName)).length
    const nested = items.filter(d => Boolean(d.parentDepartmentId || d.parent?.id)).length
    return [
      { label: 'Departments', value: items.length },
      { label: 'Active', value: active },
      { label: 'With manager', value: withManager },
      { label: 'Sub-departments', value: nested },
    ]
  }, [items])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      const status = String(item.status || 'ACTIVE').toUpperCase()
      if (statusFilter && status !== statusFilter) return false
      if (!q) return true
      return [
        item.name,
        item.description,
        item.manager?.name || item.managerName,
        item.parent?.name || item.parentDepartmentName,
      ].some(value => String(value || '').toLowerCase().includes(q))
    })
  }, [items, query, statusFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  const handleReset = () => {
    setQuery('')
    setStatusFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Departments' },
        ]}
        title="Departments"
        description="Organise teams, reporting hierarchies, and departmental leadership."
        action={<Button to="create">Create department</Button>}
      />

      {!loading && !error && (
        <AccessOverviewCard title="Departments summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="Department directory"
        description="Search and manage organisational departments."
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
          searchLabel="Search departments"
          totalCount={items.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'department-status',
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
          emptyTitle="No departments found"
          emptyDescription={items.length ? 'Try adjusting your search or filter selections.' : 'Create a department to structure your organisation.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Departments"
            getKey={row => row.id}
            records={pageItems}
            columns={[
              {
                key: 'name',
                label: 'Department',
                render: row => (
                  <div>
                    <div className="font-medium text-heading">{row.name}</div>
                    <div className="text-xs text-body">{row.description || 'No description'}</div>
                  </div>
                ),
              },
              {
                key: 'manager',
                label: 'Manager',
                render: row => row.manager?.name || row.managerName || '—',
              },
              {
                key: 'parent',
                label: 'Parent',
                render: row => row.parent?.name || row.parentDepartmentName || '—',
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
