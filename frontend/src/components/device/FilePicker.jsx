import { useRef, useState } from 'react'
import { defaultMaxFileBytes, validateSelectedFiles } from './fileValidation.js'

export default function FilePicker({ onSelect, accept = '', multiple = false, maxBytes = defaultMaxFileBytes, maxFiles = multiple ? 5 : 1, disabled = false, label = 'Choose file', children, className = '', inputClassName = '', onError }) {
  const [busy, setBusy] = useState(false), [error, setError] = useState('')
  const running = useRef(false)
  async function select(event) {
    const files = Array.from(event.currentTarget.files || [])
    event.currentTarget.value = ''
    if (!files.length || running.current) return
    running.current = true; setBusy(true); setError(''); onError?.('')
    try {
      validateSelectedFiles(files, { accept, maxBytes, maxFiles })
      await onSelect(multiple ? files : files[0])
    } catch (cause) {
      const message = cause?.message || 'Unable to select file.'
      if (onError) onError(message)
      else setError(message)
    } finally { running.current = false; setBusy(false) }
  }
  return <><label className={className}>{children ?? label}
    <input type="file" aria-label={label} className={inputClassName} accept={accept} multiple={multiple} disabled={disabled || busy} onChange={select} />
  </label>{error && <p role="alert" className="text-sm">{error}</p>}</>
}
