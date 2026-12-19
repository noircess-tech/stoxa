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
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
import { usePagination } from '../../hooks/usePagination.js'
import { accessStatuses } from '../../utils/accessConstants.js'

export default function BusinessUnitsPage({ basePath = '' }) {
  const { items, loading, error, refresh } = useBusinessUnits()
  const [query, setQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const availableTypes = useMemo(
    () => [...new Set(items.map(u => String(u.type || '').toUpperCase()).filter(Boolean))],
    [items]
  )

  const stats = useMemo(() => {
    const active = items.filter(u => String(u.status || 'ACTIVE').toUpperCase() === 'ACTIVE').length
    const linked = items.filter(u => Boolean(u.departmentId || u.department?.id)).length
    const independent = items.length - linked
    return [
      { label: 'Business units', value: items.length },
      { label: 'Active', value: active },
      { label: 'Linked to department', value: linked },
      { label: 'Independent', value: independent },
    ]
  }, [items])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      const status = String(item.status || 'ACTIVE').toUpperCase()
      const unitType = String(item.type || '').toUpperCase()
      if (statusFilter && status !== statusFilter) return false
      if (typeFilter && unitType !== typeFilter) return false
      if (!q) return true
      return [
        item.name,
        item.type,
        item.description,
        item.department?.name || item.departmentName,
        item.manager?.name || item.managerName,
      ].some(value => String(value || '').toLowerCase().includes(q))
    })
  }, [items, query, typeFilter, statusFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  const handleReset = () => {
    setQuery('')
    setTypeFilter('')
    setStatusFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Business Units' },
        ]}
        title="Business units"
        description="Manage branches, stores, warehouses, and operating locations."
        action={<Button to="create">Create business unit</Button>}
      />

      {!loading && !error && (
        <AccessOverviewCard title="Business units summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="Business unit directory"
        description="Search and configure operating locations across your organisation."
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
          searchLabel="Search business units"
          totalCount={items.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'unit-type',
              label: 'Filter by unit type',
              value: typeFilter,
              onChange: value => { setTypeFilter(value); resetPage() },
              options: [
                { value: '', label: 'All types' },
                ...availableTypes.map(type => ({ value: type, label: type })),
              ],
            },
            {
              id: 'unit-status',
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
          emptyTitle="No business units found"
          emptyDescription={items.length ? 'Try adjusting your search or filter selections.' : 'Create a business unit for a branch or operating location.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Business units"
            getKey={row => row.id}
            records={pageItems}
            columns={[
              {
                key: 'name',
                label: 'Business unit',
                render: row => (
                  <div>
                    <div className="font-medium text-heading">{row.name}</div>
                    <div className="text-xs text-body">{row.description || 'No description'}</div>
                  </div>
                ),
              },
              { key: 'type', label: 'Type', render: row => row.type || '—' },
              {
                key: 'department',
                label: 'Department',
                render: row => row.department?.name || row.departmentName || 'Independent',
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
