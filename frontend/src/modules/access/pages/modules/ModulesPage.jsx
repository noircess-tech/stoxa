import { useMemo, useState } from 'react'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../components/ui/Button.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessFilters from '../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useModuleAssignments } from '../../hooks/useModuleAssignments.js'
import { usePagination } from '../../hooks/usePagination.js'
import { unassignModule } from '../../services/moduleAccessService.js'
import { titleCase } from '../../utils/accessFormatters.js'

export default function ModulesPage({ basePath = '' }) {
  const { items, loading, error, refresh, orgId } = useModuleAssignments()
  const { state } = useAuth()
  const [query, setQuery] = useState('')
  const [targetTypeFilter, setTargetTypeFilter] = useState('')
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')

  const stats = useMemo(() => {
    const distinctModules = new Set(items.map(i => i.moduleCode).filter(Boolean)).size
    const targetTypes = new Set(items.map(i => i.targetType).filter(Boolean)).size
    const active = items.filter(i => String(i.status || 'ASSIGNED').toUpperCase() !== 'REVOKED').length
    return [
      { label: 'Total assignments', value: items.length },
      { label: 'Active', value: active },
      { label: 'Distinct modules', value: distinctModules },
      { label: 'Target scopes', value: targetTypes },
    ]
  }, [items])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return items.filter(item => {
      if (targetTypeFilter && item.targetType !== targetTypeFilter) return false
      if (!q) return true
      return [item.moduleCode, item.moduleName, item.targetType, item.targetName].some(v =>
        String(v || '').toLowerCase().includes(q)
      )
    })
  }, [items, query, targetTypeFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  async function remove(row) {
    const id = row.id || row.assignmentId
    if (!id || !state?.csrfToken) {
      if (!state?.csrfToken) setActionError('Your session could not be verified. Refresh and try again.')
      return
    }
    setBusyId(id)
    setActionError('')
    try {
      await unassignModule(orgId, id, { csrfToken: state.csrfToken })
      refresh()
    } catch (err) {
      setActionError(err.message || 'Could not remove module assignment.')
    } finally {
      setBusyId('')
    }
  }

  const handleReset = () => {
    setQuery('')
    setTargetTypeFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Modules' },
        ]}
        title="Modules"
        description="Review and manage which STOXA modules are assigned across departments, business units, roles, and users."
        action={<Button to="assign">Assign module</Button>}
      />

      {!loading && !error && (
        <AccessOverviewCard title="Module access summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="Module assignments"
        description="Search or filter active module allocations and revoke assignments where needed."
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
          searchLabel="Search module assignments"
          totalCount={items.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'target-type',
              label: 'Filter by target type',
              value: targetTypeFilter,
              onChange: value => { setTargetTypeFilter(value); resetPage() },
              options: [
                { value: '', label: 'All target types' },
                { value: 'DEPARTMENT', label: 'Department' },
                { value: 'BUSINESS_UNIT', label: 'Business unit' },
                { value: 'ROLE', label: 'Role' },
                { value: 'USER', label: 'User' },
              ],
            },
          ]}
        />

        <ErrorMessage>{actionError}</ErrorMessage>

        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && filteredRows.length === 0}
          emptyTitle="No module assignments"
          emptyDescription={items.length ? 'Try adjusting your search or filter selections.' : 'Assign modules to users, roles, departments, or business units.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Module assignments"
            records={pageItems}
            getKey={r => r.id || r.assignmentId || `${r.moduleCode}-${r.targetType}-${r.targetId}`}
            columns={[
              { key: 'module', label: 'Module', render: r => <span className="font-medium text-heading">{r.moduleName || r.moduleCode || '—'}</span> },
              { key: 'targetType', label: 'Target type', render: r => titleCase(r.targetType) },
              { key: 'target', label: 'Assigned to', render: r => r.targetName || r.targetId || '—' },
              {
                key: 'status',
                label: 'Status',
                render: r => (
                  <span className="access-badge access-badge-active">
                    {titleCase(r.status || 'ASSIGNED')}
                  </span>
                ),
              },
              {
                key: 'actions',
                label: 'Actions',
                render: r =>
                  r.id || r.assignmentId ? (
                    <Button
                      variant="outline"
                      disabled={busyId === (r.id || r.assignmentId)}
                      onClick={() => remove(r)}
                    >
                      {busyId === (r.id || r.assignmentId) ? 'Removing...' : 'Remove'}
                    </Button>
                  ) : null,
              },
            ]}
          />
        )}
      </AccessSectionCard>
    </div>
  )
}
