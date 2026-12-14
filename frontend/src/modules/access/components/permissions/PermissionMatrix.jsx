import { useMemo, useState } from 'react'

const ACTION_LABELS = { C:'Create', R:'Read', U:'Update', D:'Delete', I:'Import', E:'Export', UP:'Upload', DN:'Download', SH:'Share', RP:'Replace', SB:'Submit', AP:'Approve', RJ:'Reject', RT:'Return', CA:'Cancel', AS:'Assign', RA:'Reassign', AR:'Archive', RS:'Restore', CF:'Configure', MG:'Manage', EX:'Execute', RC:'Reconcile', AD:'Adjust', RV:'Receive', DS:'Dispatch', VF:'Verify', TM:'Terminate', EN:'Enrol', RE:'Reset', OV:'Override' }

function normalizeRows(items = []) {
  // Accept either pre-shaped catalogue rows or flat permission records from backend.
  if (!Array.isArray(items)) return []
  if (items.length && Array.isArray(items[0]?.permissions) && items[0]?.resource) {
    return items.map(row => ({
      module: row.module || 'General',
      submodule: row.submodule || 'General',
      resource: row.resource || row.name || 'Resource',
      permissions: (row.permissions || []).map(p => ({
        code: p.code || p.permissionCode || p.id,
        label: p.label || p.name || p.action || p.actionCode || p.code,
      })).filter(p => p.code),
    })).filter(row => row.permissions.length)
  }

  const map = new Map()
  for (const item of items) {
    const code = item?.code || item?.permissionCode || item?.id
    if (!code) continue
    const parts = String(code).split('.')
    const module = item.module || item.category || parts[0]?.replaceAll('_', ' ') || 'General'
    const submodule = item.submodule || parts[1]?.replaceAll('_', ' ') || 'General'
    const resource = item.resource || parts[2]?.replaceAll('_', ' ') || item.name || 'Resource'
    const actionKey = (item.actionCode || parts[3] || '').toUpperCase()
    const label = item.label || item.actionLabel || ACTION_LABELS[actionKey] || item.action || actionKey || 'Permission'
    const key = `${module}__${submodule}__${resource}`
    const row = map.get(key) || { module, submodule, resource, permissions: [] }
    if (!row.permissions.some(p => p.code === code)) row.permissions.push({ code, label })
    map.set(key, row)
  }
  return [...map.values()]
}

export default function PermissionMatrix({ items = [], selected = [], onChange, readOnly = false, compact = false, emptyMessage = 'No permissions available.' }) {
  const [query, setQuery] = useState('')
  const [moduleFilter, setModuleFilter] = useState('all')
  const catalogueRows = useMemo(() => normalizeRows(items), [items])
  const modules = useMemo(() => ['all', ...new Set(catalogueRows.map(r => r.module))], [catalogueRows])
  const selectedSet = useMemo(() => new Set(selected), [selected])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    return catalogueRows.filter(row => {
      if (moduleFilter !== 'all' && row.module !== moduleFilter) return false
      if (!q) return true
      return [row.module, row.submodule, row.resource, ...row.permissions.map(p => p.code + ' ' + p.label)].join(' ').toLowerCase().includes(q)
    })
  }, [query, moduleFilter, catalogueRows])

  const grouped = useMemo(() => rows.reduce((acc, row) => { (acc[row.module] ||= []).push(row); return acc }, {}), [rows])
  const visibleCodes = rows.flatMap(row => row.permissions.map(p => p.code))

  function setCodes(codes, checked) {
    if (readOnly) return
    const next = new Set(selectedSet)
    codes.forEach(code => checked ? next.add(code) : next.delete(code))
    onChange?.([...next])
  }
  function toggle(code) { setCodes([code], !selectedSet.has(code)) }

  if (catalogueRows.length === 0) {
    return <div className="workspace-frame rounded-panel p-5 text-sm text-body">{emptyMessage}</div>
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-end lg:justify-between">
        <div className="grid gap-3 sm:grid-cols-2 lg:max-w-2xl lg:flex-1">
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Search catalogue</span>
            <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Search module, resource, or action" className="stoxa-input" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-heading">Module</span>
            <select value={moduleFilter} onChange={e => setModuleFilter(e.target.value)} className="stoxa-input">
              {modules.map(module => <option key={module} value={module}>{module === 'all' ? 'All modules' : module}</option>)}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          {!readOnly && <>
            <button type="button" className="public-action public-action-outline" onClick={() => setCodes(visibleCodes, true)}>Select visible</button>
            <button type="button" className="public-action public-action-ghost" onClick={() => setCodes(visibleCodes, false)}>Clear visible</button>
          </>}
          <div className="inline-flex min-h-11 items-center rounded-control bg-surface px-3 text-sm text-body">
            <span className="font-semibold text-heading">{selectedSet.size}</span>&nbsp;selected
          </div>
        </div>
      </div>

      <div className="space-y-4">
        {Object.entries(grouped).map(([module, moduleRows]) => {
          const moduleCodes = moduleRows.flatMap(row => row.permissions.map(p => p.code))
          const allSelected = moduleCodes.length > 0 && moduleCodes.every(code => selectedSet.has(code))
          const someSelected = moduleCodes.some(code => selectedSet.has(code))
          return (
            <section key={module} className="workspace-frame overflow-hidden rounded-panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-accent/10 px-4 py-4 sm:px-5">
                <div>
                  <h3 className="text-base font-semibold text-heading">{module}</h3>
                  <p className="mt-1 text-sm text-body">{moduleRows.length} resources ? {moduleCodes.length} permissions</p>
                </div>
                {!readOnly && <label className="flex items-center gap-2 text-sm text-body">
                  <input type="checkbox" checked={allSelected} ref={el => { if (el) el.indeterminate = someSelected && !allSelected }}
                    onChange={e => setCodes(moduleCodes, e.target.checked)} />
                  Select module
                </label>}
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full text-left text-sm">
                  <thead className="bg-surface/60 text-body"><tr><th className="px-4 py-3 font-medium sm:px-5">Submodule</th><th className="px-4 py-3 font-medium">Resource</th><th className="px-4 py-3 font-medium">Permissions</th></tr></thead>
                  <tbody className="divide-y divide-accent/10">
                    {moduleRows.map(row => (
                      <tr key={`${row.module}-${row.submodule}-${row.resource}`} className="align-top">
                        <td className="px-4 py-3 text-body sm:px-5">{row.submodule}</td>
                        <td className="px-4 py-3 font-medium text-heading">{row.resource}</td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-2">
                            {row.permissions.map(permission => {
                              const checked = selectedSet.has(permission.code)
                              return (
                                <label key={permission.code} title={permission.code}
                                  className={`inline-flex min-h-9 cursor-pointer items-center gap-2 rounded-full border px-3 text-xs font-medium transition-colors ${checked ? 'border-accent/40 bg-accent/15 text-heading' : 'border-accent/15 bg-transparent text-body hover:bg-panel/40'} ${readOnly ? 'cursor-default' : ''}`}>
                                  <input type="checkbox" className="sr-only" checked={checked} disabled={readOnly} onChange={() => toggle(permission.code)} />
                                  <span className={`grid size-4 place-items-center rounded border ${checked ? 'border-accent bg-accent text-on-accent' : 'border-accent/30'}`} aria-hidden="true">{checked ? '?' : ''}</span>
                                  <span>{permission.label}</span>
                                </label>
                              )
                            })}
                          </div>
                          {!compact && <p className="mt-2 text-xs text-body/80">{row.permissions.map(p => p.code).join(' ? ')}</p>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )
        })}
        {rows.length === 0 && <div className="workspace-frame rounded-panel p-5 text-sm text-body">No permissions match your search.</div>}
      </div>
    </div>
  )
}
