import { useEffect, useId, useRef, useState } from 'react'
import { FileText, CloudUpload } from 'lucide-react'
import { defaultMaxFileBytes, validateSelectedFiles } from './fileValidation.js'
import { useDevice } from './useDevice.js'
import DownloadButton from './DownloadButton.jsx'
import AdaptiveDialog from '../adaptive/AdaptiveDialog.jsx'

const defaultCategories = [{ id: 'general', label: 'General document' }]
const defaultAccept = 'application/pdf,image/jpeg,image/png,image/webp,text/plain,text/csv,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const action = 'workspace-button-secondary min-h-11 rounded-control border px-3 py-2 text-sm disabled:opacity-50'
const sizeLabel = bytes => bytes >= 1048576 ? (bytes / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.ceil(bytes / 1024)) + ' KB'
const safeName = name => {
  const clean = String(name).replace(/[^a-zA-Z0-9._-]/g, '_').replace(/\.{2,}/g, '_').replace(/^[^a-zA-Z0-9]+/, '').slice(0, 128)
  return clean || 'attachment'
}
const canPreviewImage = type => ['image/jpeg','image/png','image/webp'].includes(type)
const canPreviewText = type => ['text/plain','text/csv','application/json'].includes(type)

// A module supplies scoped attachment metadata and an authorized storage adapter.
// No file data is persisted or sent anywhere by this presentation component itself.
export default function FileUploader({ attachments = [], adapter, categories = defaultCategories, accept = defaultAccept, maxBytes = defaultMaxFileBytes, maxFiles = 5, readOnly = false, localOnly = false, onChanged, title = 'Attachments' }) {
  const id = useId(), input = useRef(null), replacementInput = useRef(null)
  const active = useRef(new Map()), mounted = useRef(false), queueRef = useRef([])
  const [queue, setQueue] = useState([]), [category, setCategory] = useState(categories[0]?.id || 'general')
  const [error, setError] = useState(''), [dragging, setDragging] = useState(false)
  const replaceTarget = useRef(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false), [preview, setPreview] = useState(null)
  const { isOnline } = useDevice()
  const writable = !readOnly && Boolean(adapter?.upload)
  const connected = localOnly || isOnline
  const freeSlots = Math.max(0, maxFiles - attachments.length - queue.filter(item => !item.replaceId).length)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false; for (const controller of active.current.values()) controller.abort(); active.current.clear() }
  }, [])
  function update(transform) {
    queueRef.current = transform(queueRef.current)
    if (mounted.current) setQueue(queueRef.current)
  }
  function patch(id, values) { update(items => items.map(item => item.id === id ? { ...item, ...values } : item)) }
  function add(files, target = null) {
    if (!files.length || !writable || (target && !adapter.replace)) return
    setError('')
    try {
      const available = Math.max(0, maxFiles - attachments.length - queueRef.current.filter(item => !item.replaceId).length)
      if (target && queueRef.current.some(item => item.replaceId === target.id)) throw new Error('A replacement is already queued for this attachment.')
      validateSelectedFiles(files, { accept, maxBytes, maxFiles: target ? 1 : available })
      update(items => [...items, ...files.map(file => ({
        id: crypto.randomUUID(), file, category: target?.category || category,
        replaceId: target?.id, state: 'ready', progress: null, error: ''
      }))])
    } catch (cause) { setError(cause.message) }
  }
  async function upload(id) {
    const item = queueRef.current.find(item => item.id === id)
    if (!item || !writable || !connected || active.current.has(id) || !['ready','failed','cancelled'].includes(item.state)) return
    const controller = new AbortController()
    active.current.set(id, controller)
    patch(id, { state: 'uploading', progress: null, error: '' })
    const options = {
      category: item.category, signal: controller.signal, operationId: item.id,
      onProgress: ({ loaded, total }) => {
        if (!controller.signal.aborted && active.current.get(id) === controller && Number.isFinite(loaded) && total > 0) patch(id, { progress: Math.max(0, Math.min(100, Math.round(100 * loaded / total))) })
      }
    }
    try {
      const result = item.replaceId ? await adapter.replace(item.replaceId, item.file, options) : await adapter.upload(item.file, options)
      // A returned committed attachment wins over a late cancellation.
      if (!result?.id) throw new Error('Upload result could not be confirmed. Check attachments before retrying.')
      if (mounted.current) { update(items => items.filter(row => row.id !== id)); onChanged?.(result) }
    } catch (cause) {
      if (mounted.current) patch(id, { state: controller.signal.aborted ? 'cancelled' : 'failed', progress: null, error: controller.signal.aborted ? 'Cancelled. Check attachments before retrying.' : (cause?.message || 'Upload failed. Try again.') })
    } finally { if (active.current.get(id) === controller) active.current.delete(id) }
  }
  async function removeAttachment(item) {
    if (!item || !writable || !connected || !adapter.remove || active.current.has('delete:' + item.id)) return
    setDeleting(true); setError('')
    const controller = new AbortController()
    active.current.set('delete:' + item.id, controller)
    try {
      await adapter.remove(item.id, { signal: controller.signal })
      if (mounted.current) { setDeleteTarget(null); onChanged?.() }
    } catch (cause) { if (mounted.current && !controller.signal.aborted) setError(cause?.message || 'Unable to delete attachment.') }
    finally { active.current.delete('delete:' + item.id); if (mounted.current) setDeleting(false) }
  }
  const openFile = item => setPreview({ name: item.name || item.file.name, type: item.type || item.file.type, getBlob: item.file ? async () => item.file : signal => adapter.read(item.id, { signal }) })
  return <section aria-labelledby={id} className="min-w-0 space-y-4 border-t border-(--workspace-divider) pt-4">
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 id={id} className="font-semibold text-heading">{title}</h3><span className="text-xs">{attachments.length}/{maxFiles} attached</span></div>
    {localOnly && <p className="text-xs">Sample only — files stay in this temporary demo view. Do not select confidential documents.</p>}
    {!connected && <p role="status" className="text-sm">Reconnect to upload or manage attachments. Uploads will not restart automatically.</p>}
    {writable && <div className="space-y-3">
      <label className="grid gap-1 text-sm">Document category<select value={category} onChange={event => setCategory(event.target.value)} className="min-h-11 rounded-control border border-(--workspace-line) bg-surface px-3">
        {categories.map(value => <option key={value.id} value={value.id}>{value.label}</option>)}
      </select></label>
      <div onDragOver={event => { event.preventDefault(); if (freeSlots) setDragging(true) }} onDragLeave={() => setDragging(false)} onDrop={event => { event.preventDefault(); setDragging(false); add(Array.from(event.dataTransfer.files)) }}
        className={'grid justify-items-center gap-2 rounded-panel border border-dashed p-5 text-center ' + (dragging ? 'border-heading bg-raised' : 'border-(--workspace-line)')}>
        <CloudUpload size={26} aria-hidden="true" />
        <p className="text-sm">Drag files here or choose files from your device.</p>
        <button type="button" className={action} disabled={!freeSlots} onClick={() => input.current?.click()}>Choose files</button>
        <input ref={input} type="file" className="sr-only" aria-label="Select attachments" tabIndex={-1} accept={accept} multiple disabled={!freeSlots} onChange={event => { add(Array.from(event.currentTarget.files || [])); event.currentTarget.value = '' }} />
        <p className="text-xs">{sizeLabel(maxBytes)} per file · {freeSlots} slots available</p>
      </div>
      <input ref={replacementInput} type="file" className="sr-only" aria-label="Select replacement attachment" tabIndex={-1} accept={accept} onChange={event => { if (replaceTarget.current) add(Array.from(event.currentTarget.files || []), replaceTarget.current); event.currentTarget.value = ''; replaceTarget.current = null }} />
    </div>}
    {error && <p role="alert" className="text-sm text-red-400">{error}</p>}
    {queue.length > 0 && <ul aria-label="Upload queue" className="space-y-2">
      {queue.map(item => <li key={item.id} className="rounded-control border border-(--workspace-line) p-3">
        <div className="flex items-start gap-3"><FileText size={20} aria-hidden="true" className="shrink-0" /><div className="min-w-0 flex-1"><p className="font-medium text-heading wrap-anywhere">{item.file.name}</p><p className="text-xs">{sizeLabel(item.file.size)} · {item.replaceId ? 'Replacement · ' : ''}{item.state}</p></div></div>
        {item.state === 'uploading' && <progress className="mt-2 w-full" aria-label={'Upload progress for ' + item.file.name} max={100} {...(item.progress === null ? {} : { value: item.progress })} />}
        {item.error && <p role="alert" className="mt-2 text-xs text-red-400">{item.error}</p>}
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" className={action} onClick={() => openFile(item)}>Preview</button>
          {item.state === 'uploading' ? <button type="button" className={action} onClick={() => active.current.get(item.id)?.abort()}>Cancel upload</button> : <>
            <button type="button" className={action} disabled={!writable || !connected} onClick={() => void upload(item.id)}>{item.state === 'ready' ? 'Upload' : 'Retry upload'}</button>
            <button type="button" className={action} onClick={() => update(items => items.filter(row => row.id !== item.id))}>Remove from queue</button>
          </>}
        </div>
      </li>)}
    </ul>}
    {attachments.length ? <ul aria-label="Uploaded attachments" className="space-y-2">{attachments.map(item => <li key={item.id} className="rounded-control border border-(--workspace-line) p-3">
      <p className="font-medium text-heading wrap-anywhere">{item.name}</p>
      <p className="text-xs">{sizeLabel(item.size)} · {categories.find(value => value.id === item.category)?.label || item.category}</p>
      <div className="mt-3 flex flex-wrap items-start gap-2">
        {adapter?.read && <><button type="button" className={action} disabled={!connected} onClick={() => openFile(item)}>View</button>
          <DownloadButton filename={safeName(item.name)} disabled={!connected} getFile={() => adapter.read(item.id, {})} /></>}
        {writable && adapter.replace && <button type="button" className={action} disabled={!connected || deleting || queue.some(row => row.replaceId === item.id)} onClick={() => { replaceTarget.current = item; replacementInput.current?.click() }}>Replace</button>}
        {writable && adapter.remove && <button type="button" className={action} disabled={!connected || queue.some(row => row.replaceId === item.id)} onClick={() => setDeleteTarget(item)}>Delete</button>}
      </div>
    </li>)}</ul> : <p className="text-sm">No attachments yet.</p>}
    <AdaptiveDialog open={Boolean(deleteTarget)} title="Delete attachment?" onClose={() => { if (!deleting) setDeleteTarget(null) }}>
      <p className="text-sm wrap-anywhere">Remove {deleteTarget?.name} from this record?</p>
      <div className="mt-4 flex flex-wrap gap-2"><button type="button" className={action} disabled={deleting} onClick={() => setDeleteTarget(null)}>Keep attachment</button><button type="button" className={action} disabled={deleting || !connected} onClick={() => void removeAttachment(deleteTarget)}>{deleting ? 'Deleting…' : 'Delete attachment'}</button></div>
    </AdaptiveDialog>
    {preview && <AttachmentPreview key={preview.name} preview={preview} onClose={() => setPreview(null)} />}
  </section>
}

function AttachmentPreview({ preview, onClose }) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    let url
    Promise.resolve().then(() => preview.getBlob(controller.signal)).then(async blob => {
      if (controller.signal.aborted) return
      if (!(blob instanceof Blob)) throw new Error('Unable to read attachment.')
      if (canPreviewImage(blob.type) && blob.size <= 10 * 1024 * 1024) {
        url = URL.createObjectURL(blob); setResult({ url })
      } else if (canPreviewText(blob.type) && blob.size <= 65536) {
        const text = await blob.text()
        if (!controller.signal.aborted) setResult({ text })
      } else setResult({ unsupported: true })
    }).catch(cause => { if (!controller.signal.aborted) setResult({ error: cause?.message || 'Unable to preview attachment.' }) })
    return () => { controller.abort(); if (url) URL.revokeObjectURL(url) }
  }, [preview])
  return <AdaptiveDialog open title={preview.name} onClose={onClose}>
    {!result ? <p role="status">Loading preview…</p> : result.error ? <p role="alert">{result.error}</p> : result.url ? <img src={result.url} alt="Attachment preview" className="mx-auto max-h-[50dvh] max-w-full object-contain" /> : result.text !== undefined ? <pre className="max-h-[50dvh] overflow-auto whitespace-pre-wrap break-all text-sm">{result.text}</pre> : <p>Preview is unavailable for this file type or size. Download the file to view it in an appropriate application.</p>}
  </AdaptiveDialog>
}
