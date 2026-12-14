import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import AccessStatusBadge from '../../components/shared/AccessStatusBadge.jsx'
import { useUsers } from '../../hooks/useUsers.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function UsersPage() {
  const { items, loading, error, refresh } = useUsers()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item => [formatName(item), item.email, item.username, item.role?.name || item.roleName].some(v => String(v || '').toLowerCase().includes(q)))
  }, [items, query])

  return (
    <div className="space-y-6">
      <AccessHeader title="Users" description="Manage people who can access this organisation." action={<Button to="add">Add user</Button>} />
      <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search users" /></div>
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && rows.length === 0} emptyTitle="No users found" emptyDescription="Add a user to grant organisation access." />
      {!loading && !error && rows.length > 0 && (
        <AdaptiveTable label="Users"
          columns={[
            { key: 'name', label: 'Name', render: row => <div><div className="font-medium">{formatName(row)}</div><div className="text-xs text-body">{row.email || '?'}</div></div> },
            { key: 'role', label: 'Role', render: row => row.role?.name || row.roleName || '?' },
            { key: 'status', label: 'Status', render: row => <AccessStatusBadge status={row.status || row.membershipStatus} /> },
            { key: 'open', label: '', render: row => <Link to={encodeURIComponent(row.id || row.userId)} className="text-sm font-medium text-heading">View</Link> },
          ]}
          records={rows}
          getKey={(row) => row.id || row.userId}
        />
      )}
    </div>
  )
}
