import { useMemo, useState } from 'react'
import Button from '../../../../components/ui/Button.jsx'
import ErrorMessage from '../../../../components/feedback/ErrorMessage.jsx'
import { useAuth } from '../../../../context/AuthContext.jsx'
import AccessHeader from '../../components/layout/AccessHeader.jsx'
import AccessPageState from '../../components/shared/AccessPageState.jsx'
import AdaptiveSearch from '../../../../components/adaptive/AdaptiveSearch.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import { useModuleAssignments } from '../../hooks/useModuleAssignments.js'
import { unassignModule } from '../../services/moduleAccessService.js'

export default function ModulesPage() {
  const { items, loading, error, refresh, orgId } = useModuleAssignments()
  const { state } = useAuth()
  const [query, setQuery] = useState('')
  const [busyId, setBusyId] = useState('')
  const [actionError, setActionError] = useState('')
  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter(item => [item.moduleCode, item.moduleName, item.targetType, item.targetName].some(v => String(v||'').toLowerCase().includes(q)))
  }, [items, query])

  async function remove(row) {
    const id = row.id || row.assignmentId
    if (!id || !state?.csrfToken) { if(!state?.csrfToken) setActionError('Your session could not be verified. Refresh and try again.'); return }
    setBusyId(id); setActionError('')
    try { await unassignModule(orgId, id, { csrfToken: state.csrfToken }); refresh() }
    catch (err) { setActionError(err.message || 'Could not remove module assignment.') } finally { setBusyId('') }
  }

  return (
    <div className="space-y-6">
      <AccessHeader title="Modules" description="Review and manage module access assignments." action={<Button to="assign">Assign module</Button>} />
      <div className="max-w-sm"><AdaptiveSearch value={query} onChange={setQuery} label="Search module assignments" /></div>
      <ErrorMessage>{actionError}</ErrorMessage>
      <AccessPageState loading={loading} error={error} onRetry={refresh} empty={!loading && !error && rows.length===0} emptyTitle="No module assignments" emptyDescription="Assign modules to users, roles, departments, or business units." />
      {!loading && !error && rows.length > 0 && <AdaptiveTable label="Module assignments" columns={[
        { key:'module', label:'Module', render:r=>r.moduleName || r.moduleCode || '?' },
        { key:'targetType', label:'Target type', render:r=>r.targetType || '?' },
        { key:'target', label:'Assigned to', render:r=>r.targetName || r.targetId || '?' },
        { key:'status', label:'Status', render:r=>r.status || 'Assigned' },
        { key:'actions', label:'', render:r => (r.id || r.assignmentId) ? <Button variant="outline" disabled={busyId===(r.id||r.assignmentId)} onClick={()=>remove(r)}>{busyId===(r.id||r.assignmentId)?'Removing...':'Remove'}</Button> : null },
      ]} records={rows} getKey={r=>r.id || r.assignmentId || `${r.moduleCode}-${r.targetType}-${r.targetId}`} />}
    </div>
  )
}
