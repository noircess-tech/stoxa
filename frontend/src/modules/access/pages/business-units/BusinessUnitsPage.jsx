import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../../components/ui/Button.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import { useBusinessUnits } from '../../hooks/useBusinessUnits.js'
export default function BusinessUnitsPage() {
  const { items, loading, error, refresh } = useBusinessUnits()
  const [query,setQuery]=useState('')
  const rows = useMemo(()=>{const q=query.trim().toLowerCase(); return q?items.filter(i=>[i.name,i.type,i.description].some(v=>String(v||'').toLowerCase().includes(q))):items},[items,query])
  return <div className="space-y-6">
    <AccessHeader title="Business units" description="Manage branches and operating units." action={<Button to="create">Create business unit</Button>} />
    <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search business units" /></div>
    <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading&&!error&&rows.length===0} emptyTitle="No business units found" emptyDescription="Create a business unit for a branch or operating location." />
    {!loading && !error && rows.length>0 && <AdaptiveTable label="Business units" getKey={(row) => row.id} columns={[
      {key:'name',label:'Business unit',render:r=><div><div className="font-medium">{r.name}</div><div className="text-xs text-body">{r.description||r.type||'?'}</div></div>},
      {key:'type',label:'Type',render:r=>r.type||'?'},
      {key:'open',label:'',render:r=><Link to={encodeURIComponent(r.id)} className="text-sm font-medium text-heading">View</Link>},
    ]} records={rows} />}
  </div>
}

