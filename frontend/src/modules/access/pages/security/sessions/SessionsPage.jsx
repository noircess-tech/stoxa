import { Smartphone } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ErrorMessage from '../../../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../../../components/ui/Button.jsx'
import AdaptiveTable from '../../../../../components/adaptive/AdaptiveTable.jsx'
import { useAuth } from '../../../../../context/AuthContext.jsx'
import { useSessions } from '../../../../security/hooks/useSessions.js'
import AccessHeader from '../../../components/layout/AccessHeader.jsx'
import AccessFilters from '../../../components/shared/AccessFilters.jsx'
import AccessOverviewCard from '../../../components/shared/AccessOverviewCard.jsx'
import AccessPageState from '../../../components/shared/AccessPageState.jsx'
import AccessPagination from '../../../components/shared/AccessPagination.jsx'
import AccessSectionCard from '../../../components/shared/AccessSectionCard.jsx'
import { usePagination } from '../../../hooks/usePagination.js'
import { formatDateTime } from '../../../utils/accessFormatters.js'

export default function SessionsPage({ basePath = '' }) {
  const { state } = useAuth()
  const { sessions, loading, error, busyId, refresh, revoke } = useSessions()
  const [localError, setLocalError] = useState('')
  const [endingAll, setEndingAll] = useState(false)
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')

  const securityPath = basePath ? `${basePath}/security` : '..'

  const activeCount = sessions.filter(s => s.current || !s.revokedAt).length
  const endedCount = sessions.filter(s => s.revokedAt && !s.current).length

  const filteredSessions = useMemo(() => {
    const q = query.trim().toLowerCase()
    return sessions.filter(session => {
      const isEnded = Boolean(session.revokedAt) && !session.current
      if (statusFilter === 'ACTIVE' && isEnded) return false
      if (statusFilter === 'ENDED' && !isEnded) return false
      if (!q) return true
      return [session.deviceName, session.userAgent, session.ipAddress, session.location].some(v =>
        String(v || '').toLowerCase().includes(q)
      )
    })
  }, [sessions, query, statusFilter])

  const { page, pageSize, totalItems, totalPages, pageItems, setPage, setPageSize, resetPage } = usePagination(filteredSessions, 10)

  async function onRevoke(session) {
    setLocalError('')
    if (!state?.csrfToken) {
      setLocalError('Your session could not be verified. Refresh and try again.')
      return
    }
    const result = await revoke(session.id, state.csrfToken)
    if (!result.ok) setLocalError(result.error?.message || 'We could not end that session.')
  }

  async function endOthers() {
    if (!state?.csrfToken) {
      setLocalError('Your session could not be verified. Refresh and try again.')
      return
    }
    const others = sessions.filter(s => !s.current && !s.revokedAt)
    if (!others.length) return
    setEndingAll(true)
    setLocalError('')
    for (const session of others) {
      const result = await revoke(session.id, state.csrfToken)
      if (!result.ok) {
        setLocalError(result.error?.message || 'Some sessions could not be ended.')
        break
      }
    }
    setEndingAll(false)
    refresh()
  }

  const handleReset = () => {
    setQuery('')
    setStatusFilter('')
    resetPage()
  }

  const otherActiveCount = sessions.filter(s => !s.current && !s.revokedAt).length

  return (
    <div className="space-y-6">
      <AccessHeader
        breadcrumbs={[
          { label: 'Access', to: basePath || '../..' },
          { label: 'Security', to: securityPath },
          { label: 'Sessions' },
        ]}
        title="Sessions"
        description="Review devices signed in to your account and end sessions you no longer trust."
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={refresh} disabled={loading || endingAll}>
              Refresh
            </Button>
            <Button
              variant="outline"
              onClick={endOthers}
              disabled={loading || endingAll || otherActiveCount === 0}
            >
              {endingAll ? 'Ending...' : 'End other sessions'}
            </Button>
          </div>
        }
      />

      {!loading && !error && (
        <AccessOverviewCard
          title="Sessions summary"
          metrics={[
            { label: 'Total sessions', value: sessions.length },
            { label: 'Active', value: activeCount },
            { label: 'Ended', value: endedCount },
            { label: 'Other active', value: otherActiveCount },
          ]}
        />
      )}

      <ErrorMessage>{localError}</ErrorMessage>

      <AccessSectionCard
        title="Device sessions"
        description="Active and recently ended authentication sessions for this account."
        footer={
          !loading && !error && filteredSessions.length > 0 ? (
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
          searchLabel="Search sessions"
          totalCount={sessions.length}
          filteredCount={filteredSessions.length}
          onReset={handleReset}
          filters={[
            {
              id: 'session-status',
              label: 'Filter by status',
              value: statusFilter,
              onChange: value => { setStatusFilter(value); resetPage() },
              options: [
                { value: '', label: 'All sessions' },
                { value: 'ACTIVE', label: 'Active only' },
                { value: 'ENDED', label: 'Ended only' },
              ],
            },
          ]}
        />

        <AccessPageState
          loading={loading}
          error={error}
          onRetry={refresh}
          empty={!loading && !error && filteredSessions.length === 0}
          emptyTitle="No matching sessions"
          emptyDescription={sessions.length ? 'Try adjusting your search or filter selections.' : 'There are no active sessions for your account.'}
        />

        {!loading && !error && pageItems.length > 0 && (
          <AdaptiveTable
            label="Sessions"
            records={pageItems}
            getKey={session => session.id}
            columns={[
              {
                key: 'device',
                label: 'Device',
                render: session => (
                  <div className="flex items-start gap-2.5">
                    <Smartphone size={18} className="mt-0.5 shrink-0 text-body" aria-hidden="true" />
                    <div>
                      <p className="font-medium text-heading">
                        {session.deviceName || session.userAgent || 'Unknown device'}
                        {session.current && <span className="ml-2 text-xs text-accent">(This device)</span>}
                      </p>
                      <p className="text-xs text-body">
                        {session.ipAddress || '—'}{session.location ? ` · ${session.location}` : ''}
                      </p>
                    </div>
                  </div>
                ),
              },
              {
                key: 'lastSeenAt',
                label: 'Last active',
                render: session => formatDateTime(session.lastSeenAt || session.createdAt),
              },
              {
                key: 'status',
                label: 'Status',
                render: session => {
                  const ended = Boolean(session.revokedAt) && !session.current
                  return (
                    <span className={`access-badge ${ended ? 'access-badge-inactive' : 'access-badge-active'}`}>
                      {ended ? 'Ended' : 'Active'}
                    </span>
                  )
                },
              },
              {
                key: 'actions',
                label: 'Actions',
                render: session => {
                  const ended = Boolean(session.revokedAt) && !session.current
                  return (
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        to={`${basePath ? `${basePath}/security/sessions` : '.'}/${encodeURIComponent(session.id)}`}
                        className="text-sm font-medium text-heading hover:text-accent"
                      >
                        Details
                      </Link>
                      {!session.current && !ended && (
                        <Button
                          variant="outline"
                          disabled={busyId === session.id}
                          onClick={() => onRevoke(session)}
                        >
                          {busyId === session.id ? 'Ending...' : 'End session'}
                        </Button>
                      )}
                    </div>
                  )
                },
              },
            ]}
          />
        )}
      </AccessSectionCard>
    </div>
  )
}
