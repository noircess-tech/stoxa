import { useRef, useState } from 'react'
import { saveTemporaryFile } from '../../mobile/native/files.js'
import { shareContent } from '../../mobile/native/sharing.js'

export default function DownloadButton({ getFile, filename, disabled = false }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const pending = useRef(false)
  async function download() {
    if (pending.current || disabled) return
    pending.current = true
    setBusy(true)
    setError('')
    let file
    try {
      file = await saveTemporaryFile(await getFile(), filename)
      if (file) await shareContent({ title: filename, files: [file.uri] })
    } catch (cause) {
      if (cause?.name !== 'AbortError') setError(cause?.message || 'Download failed. Try again.')
    } finally {
      if (file) await file.remove().catch(() => {})
      pending.current = false
      setBusy(false)
    }
  }
  return <div><button type="button" disabled={busy || disabled} onClick={download} className="workspace-button-secondary min-h-11 rounded-control border px-4">{busy ? 'Preparing file…' : 'Download'}</button>{error && <p role="alert">{error}</p>}</div>
}
