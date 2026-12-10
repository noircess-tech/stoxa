import { useRef, useState } from 'react'
import { shareContent } from '../../mobile/native/sharing.js'
export default function ShareButton({ content }) {
  const [error, setError] = useState(''), [busy, setBusy] = useState(false)
  const pending = useRef(false)
  async function share() {
    if (pending.current) return
    pending.current = true
    setBusy(true); setError('')
    try { await shareContent(content) }
    catch (cause) { if (cause?.name !== 'AbortError') setError(cause?.message || 'Unable to share.') }
    finally { pending.current = false; setBusy(false) }
  }
  return <div><button type="button" disabled={busy} onClick={share} className="workspace-button-secondary min-h-11 rounded-control border px-4">Share</button>{error && <p role="alert">{error}</p>}</div>
}
