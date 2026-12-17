import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import SampleAttachments from './SampleAttachments.jsx'
import DownloadButton from '../../../../components/device/DownloadButton.jsx'
import ScanButton from '../../../../components/device/ScanButton.jsx'
import Button from '../../../../components/ui/Button.jsx'
import AdaptiveDialog from '../../../../components/adaptive/AdaptiveDialog.jsx'
import AdaptiveTable from '../../../../components/adaptive/AdaptiveTable.jsx'
import AdaptiveForm from '../../../../components/adaptive/AdaptiveForm.jsx'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'
import WorkspaceEmptyState from '../WorkspaceEmptyState.jsx'

const recordField = 'min-h-11 w-full rounded-control border border-(--workspace-line) bg-raised px-3 py-2 text-sm text-heading'

export default function ApplicationRecords({ app }) {
  const { demo } = useWorkspace()
  const path = useWorkspaceNavigation()
  const apps = useApplicationAccess()
  const [params] = useSearchParams()
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState('')
  const [editor, setEditor] = useState(null)
  const [notice, setNotice] = useState('')
  const records = demo.records.filter(record => record.applicationId === app.id)
  const recordId = params.get('record')
  const selected = records.find(record => record.id === recordId)
  const search = query.trim().toLowerCase()
  const matches = records.filter(record => (!status || record.status === status) &&
    [record.title, record.description, record.reference].some(value => value.toLowerCase().includes(search)))

  function save(event) {
    event.preventDefault()
    const form = event.currentTarget
    const fields = new FormData(form)
    const title = fields.get('title').trim()
    if (!title) {
      const input = form.elements.namedItem('title')
      input.setCustomValidity('Enter a record name.')
      input.reportValidity()
      return
    }
    demo.saveRecord({ id: editor.id, applicationId: app.id, title, description: fields.get('description').trim() })
    setEditor(null)
    setNotice('Sample record saved.')
  }

  return (
    <section aria-label="Sample records" className="space-y-4">
      {recordId ? (
        <>
          <Button variant="ghost" className="px-2!" to={path(app.path)}>All records</Button>
          {selected ? (
            <div className="workspace-frame max-w-3xl space-y-4 rounded-panel p-5 sm:p-7">
              <p className="text-xs font-medium">{selected.reference} · {demo.branches[selected.branch]}</p>
              <h2 className="text-xl font-semibold wrap-anywhere text-heading">{selected.title}</h2>
              {selected.description && <p className="text-sm leading-relaxed wrap-anywhere">{selected.description}</p>}
              <p role="status" className="text-sm">{selected.status}</p>
              <div className="flex flex-wrap gap-2">
                {demo.canEdit && selected.status !== 'Approved' && (
                  <Button variant="outline" onClick={() => setEditor(selected)}>Edit sample record</Button>
                )}
                {demo.canEdit && selected.status === 'Draft' && (
                  <Button onClick={() => demo.submitRecord(selected.id)}>Submit sample for approval</Button>
                )}
                {demo.canApprove && selected.status === 'Awaiting approval' && (
                  <Button onClick={() => demo.approveRecord(selected.id)}>Approve sample</Button>
                )}
              </div>
              <DownloadButton filename="stoxa-sample-record.json" getFile={() => new Blob([JSON.stringify({ sample: true, title: selected.title, reference: selected.reference, status: selected.status, description: selected.description }, null, 2)], { type: 'application/json' })} />
              <SampleAttachments key={selected.id + ':' + workspaceScope(demo)} readOnly={!demo.canEdit || selected.status === 'Approved'} />
              <RelatedRecords selected={selected} records={demo.records} applications={apps} path={path} />
            </div>
          ) : <WorkspaceEmptyState title="Sample record unavailable" description="Choose a record in your current perspective." />}
        </>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="workspace-section-title">Sample records</h2>
            {demo.canEdit && demo.canCreate && (
              <Button variant="outline" onClick={() => setEditor({})}>
                <Plus size={17} strokeWidth={1.6} aria-hidden="true" /> Add sample record
              </Button>
            )}
          </div>
          <div className="flex flex-wrap gap-3">
            <label className="workspace-frame flex min-h-11 w-full max-w-sm items-center gap-3 rounded-control px-3">
              <Search size={18} strokeWidth={1.5} aria-hidden="true" />
              <input type="search" aria-label="Search sample records" placeholder="Search sample records" value={query}
                onChange={event => setQuery(event.target.value)} className="min-h-11 w-full min-w-0 bg-transparent text-sm text-heading" />
            </label>
            {['inventory', 'warehouse', 'point-of-sale', 'product'].includes(app.id) && <ScanButton onScan={({ value }) => setQuery(value)}>Scan sample barcode</ScanButton>}
            <select aria-label="Record status" value={status} onChange={event => setStatus(event.target.value)}
              className="min-h-11 rounded-control border border-(--workspace-line) bg-raised px-3 text-sm text-heading">
              <option value="">All statuses</option>
              {[...new Set(records.map(record => record.status))].map(value => <option key={value}>{value}</option>)}
            </select>
          </div>
          {matches.length > 0 ? (
            <AdaptiveTable label="Sample records" records={matches} getKey={record => record.id}
              columns={[
                { key: 'title', label: 'Record', render: record => <span className="font-medium text-heading">{record.title}</span> },
                { key: 'reference', label: 'Reference' },
                { key: 'status', label: 'Status' },
                { key: 'open', label: 'Action', render: record => <Button variant="ghost" to={path(app.path + '?record=' + encodeURIComponent(record.id))} aria-label={'Open ' + record.title}>Open record</Button> },
              ]} />
          ) : <WorkspaceEmptyState title="No matching sample records" description="Try another search, filter, or perspective." />}
        </>
      )}
      <p role="status" className={notice ? 'text-sm' : 'sr-only'}>{notice}</p>
      <AdaptiveDialog open={Boolean(editor)} onClose={() => setEditor(null)} title={editor?.id ? 'Edit sample record' : 'Add sample record'}
        className="workspace-dialog">
        {editor && (
          <AdaptiveForm onSubmit={save} columns={1} actions={<Button type="submit">Save sample record</Button>}>
            <label className="grid gap-1.5 text-sm text-heading">Record name
              <input name="title" defaultValue={editor.title ?? ''} maxLength={100} required className={recordField}
                onInput={event => event.currentTarget.setCustomValidity('')} />
            </label>
            <label className="grid gap-1.5 text-sm text-heading">Description
              <textarea name="description" defaultValue={editor.description ?? ''} maxLength={400} rows={3} className={recordField} />
            </label>
          </AdaptiveForm>
        )}
      </AdaptiveDialog>
    </section>
  )
}

function workspaceScope(demo) {
  return JSON.stringify([demo.canEdit, demo.canApprove, demo.plan?.code, demo.scopedBranches])
}

function RelatedRecords({ selected, records, applications, path }) {
  const related = records.flatMap(record => {
    if (record.reference !== selected.reference || record.id === selected.id) return []
    const app = applications.find(item => item.canOpen && item.id === record.applicationId)
    return app ? [{ record, app }] : []
  })
  if (!related.length) return null
  return (
    <section className="border-t border-(--workspace-divider) pt-4" aria-label="Related records">
      <h3 className="font-semibold text-heading">Related records</h3>
      <ul className="mt-1">
        {related.map(({ record, app }) => (
          <li key={record.id}>
            <Button variant="ghost" className="px-2! text-left" to={path(app.path + '?record=' + encodeURIComponent(record.id))}>
              {app.name} · {record.category}
            </Button>
          </li>
        ))}
      </ul>
    </section>
  )
}
