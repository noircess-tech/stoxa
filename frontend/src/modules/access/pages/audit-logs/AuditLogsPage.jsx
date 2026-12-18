import { useMemo, useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import { useWorkspace } from '../../../workspace/hooks/useWorkspace.js'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessFilters from '../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../components/shared/AccessSectionCard.jsx'
import { useAccessResource } from '../../hooks/useAccessResource.js'
import { usePagination } from '../../hooks/usePagination.js'
import { listAuditLogs } from '../../services/auditLogService.js'
import { formatDateTime } from '../../utils/accessFormatters.js'

export default function AuditLogsPage({ basePath = '' }) {
  const { workspace } = useWorkspace()
  const orgId = workspace?.organisation?.id
  const { data, loading, error, refresh } = useAccessResource(
    ({ signal }) => (orgId ? listAuditLogs(orgId, { signal }) : Promise.resolve({ items: [] })),
    [orgId]
  )
  const logs = useMemo(() => (Array.isArray(data) ? data : data?.items || data?.logs || []), [data])

  const [query, setQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const modules = useMemo(() => [...new Set(logs.map(l => l.module).filter(Boolean))], [logs])

  const stats = useMemo(() => {
    const successCount = logs.filter(l => l.status === 'success').length
    const warningCount = logs.filter(l => l.status === 'warning').length
    const dangerCount = logs.filter(l => l.status === 'danger').length
    return [
      { label: 'Total events', value: logs.length },
      { label: 'Succeeded', value: successCount },
      { label: 'Warnings', value: warningCount },
      { label: 'Failed / Alerts', value: dangerCount },
    ]
  }, [logs])

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return logs.filter(log => {
      if (moduleFilter && log.module !== moduleFilter) return false
      if (statusFilter && log.status !== statusFilter) return false
      if (!q) return true
      return [log.actor, log.action, log.module, log.target].some(v =>
        String(v || '').toLowerCase().includes(q)
      )
    })
  }, [logs, query, moduleFilter, statusFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredRows, 10)

  const handleReset = () => {
    setQuery('')
    setModuleFilter('')
    setStatusFilter('')
    resetPage()
  }

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '..' },
          { label: 'Audit Logs' },
        ]}
        title="Audit Logs"
        description="Review access control changes, administrative events, and security activity across your organisation."
        action={
          <Button variant="outline" onClick={refresh} disabled={loading}>
            Refresh
          </Button>
        }
      />

      {!loading && !error && (
        <AccessOverviewCard title="Activity summary" metrics={stats} />
      )}

      <AccessSectionCard
        title="Recent activity"
        description="Chronological access and security audit events."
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
          searchLabel="Search audit logs"
          totalCount={logs.length}
          filteredCount={filteredRows.length}
          onReset={handleReset}
          filters={[
            {
              id: 'audit-module',
              label: 'Filter by module',
              value: moduleFilter,
              onChange: value => { setModuleFilter(value); resetPage() },
              options: [
                { value: '', label: 'All modules' },
                ...modules.map(m => ({ value: m, label: m })),
              ],
            },
            {
              id: 'audit-status',
              label: 'Filter by status',
              value: statusFilter,
              onChange: value => { setStatusFilter(value); resetPage() },
              options: [
                { value: '', label: 'All statuses' },
                { value: 'success', label: 'Success' },
                { value: 'warning', label: 'Warning' },
                { value: 'danger', label: 'Alert / Failed' },
              ],
            },
          ]}
        />

        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && filteredRows.length === 0}
          emptyTitle="No audit events"
          emptyDescription={logs.length ? 'Try adjusting your search or filter selections.' : 'Audit events will appear here when recorded by your organisation.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Audit logs"
            records={pageItems}
            getKey={log => log.id}
            columns={[
              {
                key: 'at',
                label: 'Time',
                render: log => <span className="text-heading">{formatDateTime(log.at)}</span>,
              },
              {
                key: 'actor',
                label: 'Actor',
                render: log => (
                  <div className="flex items-center gap-2">
                    <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[var(--color-access-blue-light)] text-xs font-bold text-[var(--color-access-blue)]">
                      {(log.actor || 'A')[0].toUpperCase()}
                    </span>
                    <span className="truncate text-heading">{log.actor}</span>
                  </div>
                ),
              },
              { key: 'action', label: 'Action', render: log => <span className="font-medium text-heading">{log.action}</span> },
              { key: 'module', label: 'Module', render: log => log.module || '—' },
              { key: 'target', label: 'Target', render: log => log.target || '—' },
              {
                key: 'status',
                label: 'Status',
                render: log => (
                  <span
                    className={`access-badge ${
                      log.status === 'success'
                        ? 'access-badge-active'
                        : log.status === 'warning'
                          ? 'access-badge-invited'
                          : 'access-badge-danger'
                    }`}
                  >
                    {log.status ? log.status.charAt(0).toUpperCase() + log.status.slice(1) : 'Recorded'}
                  </span>
                ),
              },
            ]}
          />
        )}
      </AccessSectionCard>
    </div>
  )
}
