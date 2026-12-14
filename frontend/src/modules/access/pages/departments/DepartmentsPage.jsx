import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import { useDepartments } from '../../hooks/useDepartments.js'

export default function DepartmentsPage() {
  const { items, loading, error, refresh } = useDepartments()
  const [query, setQuery] = useState('')
  const rows = useMemo(() => { const q=query.trim().toLowerCase(); return q?items.filter(i=>[i.name,i.description].some(v=>String(v||'').toLowerCase().includes(q))):items }, [items, query])
  return <div className="space-y-6">
    <AccessHeader title="Departments" description="Organise users into departments." action={<Button to="create">Create department</Button>} />
    <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search departments" /></div>
    <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && rows.length===0} emptyTitle="No departments found" emptyDescription="Create a department to structure your organisation." />
    {!loading && !error && rows.length>0 && <AdaptiveTable label="Departments" getKey={(row) => row.id} columns={[
      { key:'name', label:'Department', render:r=><div><div className="font-medium">{r.name}</div><div className="text-xs text-body">{r.description||'No description'}</div></div> },
      { key:'manager', label:'Manager', render:r=>r.manager?.name || r.managerName || '?' },
      { key:'open', label:'', render:r=><Link to={encodeURIComponent(r.id)} className="text-sm font-medium text-heading">View</Link> },
    ]} records={rows} />}
  </div>
}


