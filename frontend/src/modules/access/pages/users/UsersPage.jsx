import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import UserDirectory from '../../components/shared/UserDirectory.jsx'
import { useUsers } from '../../hooks/useUsers.js'
import { formatName } from '../../utils/accessFormatters.js'

export default function UsersPage({ basePath = '' }) {
  const { items, loading, error, refresh } = useUsers()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item => [formatName(item), item.email, item.username, item.role?.name || item.roleName].some(v => String(v || '').toLowerCase().includes(q)))
  }, [items, query])

  return (
    <div className="space-y-6">
      <AccessHeader
        title="Users"
        description="Manage people who can access this organisation."
        action={<Button to="add">Add user</Button>}
      />
      <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search users" /></div>
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && rows.length === 0} emptyTitle="No users found" emptyDescription="Add a user to grant organisation access." />
      {!loading && !error && rows.length > 0 && (
        <UserDirectory users={rows} basePath={basePath} />
      )}
    </div>
  )
}
