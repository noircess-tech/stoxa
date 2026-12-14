import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import { useRoles } from '../../hooks/useRoles.js'

export default function RolesPage() {
  const { items, loading, error, refresh } = useRoles()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item => [item.name, item.description, item.scopeType].some(v => String(v||'').toLowerCase().includes(q)))
  }, [items, query])
  return (
    <div className="space-y-6">
      <AccessHeader title="Roles" description="Define reusable access roles for your organisation." action={<Button to="create">Create role</Button>} />
      <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search roles" /></div>
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && rows.length === 0} emptyTitle="No roles found" emptyDescription="Create a role to group permissions." />
      {!loading && !error && rows.length > 0 && (
        <AdaptiveTable label="Roles" getKey={(row) => row.id}
          columns={[
            { key: 'name', label: 'Role', render: row => <div><div className="font-medium">{row.name}</div><div className="text-xs text-body">{row.description || 'No description'}</div></div> },
            { key: 'scopeType', label: 'Scope', render: row => row.scopeType || '?' },
            { key: 'permissions', label: 'Permissions', render: row => Array.isArray(row.permissions) ? row.permissions.length : row.permissionCount ?? '?' },
            { key: 'open', label: '', render: row => <Link to={encodeURIComponent(row.id)} className="text-sm font-medium text-heading">View</Link> },
          ]}
          records={rows}
        />
      )}
    </div>
  )
}


