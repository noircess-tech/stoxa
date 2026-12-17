import { useEffect, useRef, useState } from 'react'
import { scanBarcode } from '../../mobile/native/barcode.js'
import { isNative } from '../../mobile/platform.js'

export default function BarcodeScanner({ onScan, onClose }) {
  const video = useRef(null), task = useRef(null)
  const [value, setValue] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false)
  useEffect(() => () => task.current?.abort(), [])
  async function run(manual = false) {
    if (task.current || (manual && !value.trim())) return
    const controller = new AbortController()
    task.current = controller
    setBusy(true); setError('')
    try {
      const result = manual ? { value: value.trim(), format: 'manual' } : await scanBarcode({ video: video.current, signal: controller.signal })
      if (controller.signal.aborted) return
      if (!result?.value) { setError('No barcode detected. Try again or enter it manually.'); return }
      if (result.value.length > 512) { setError('This barcode is too long.'); return }
      await onScan(result)
    } catch (cause) {
      if (!controller.signal.aborted) setError(cause?.message || 'Unable to scan. Enter the barcode manually.')
    } finally {
      task.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  const button = 'workspace-button-secondary min-h-11 rounded-control border px-4 text-sm disabled:opacity-50'
  return <section aria-label="Barcode scanner" className="workspace-frame w-full max-w-md space-y-3 rounded-panel p-4">
    {!isNative && <video ref={video} muted playsInline hidden={!busy} className="max-h-64 w-full rounded-xl" />}
    <div className="flex flex-wrap gap-2">
      <button className={button} type="button" disabled={busy} onClick={() => void run()}>{busy ? 'Scanning…' : 'Start camera scan'}</button>
      <button className={button} type="button" onClick={() => { task.current?.abort(); onClose?.() }}>Close</button>
    </div>
    <form className="space-y-3" onSubmit={event => { event.preventDefault(); void run(true) }}>
      <label className="grid gap-1 text-sm">Barcode<input className="min-h-11 w-full rounded-control border border-(--workspace-line) bg-surface px-3" value={value} maxLength={512} disabled={busy} onChange={event => setValue(event.target.value)} /></label>
      <button className={button} type="submit" disabled={busy || !value.trim()}>Use barcode</button>
    </form>
    {error && <p role="alert" className="text-sm">{error}</p>}
  </section>
}
