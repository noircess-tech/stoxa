import { useRef, useState } from 'react'
import FileUploader from '../../../../components/device/FileUploader.jsx'

const categories = [{ id: 'general', label: 'General document' }, { id: 'invoice', label: 'Invoice' }, { id: 'receipt', label: 'Receipt' }, { id: 'supporting', label: 'Supporting document' }]

export default function SampleAttachments({ readOnly }) {
  const [attachments, setAttachments] = useState([])
  const files = useRef(new Map())
  async function store(file, { category, signal, onProgress, operationId }, replaceId) {
    const reader = file.stream().getReader()
    let loaded = 0
    const cancel = () => { void reader.cancel().catch(() => {}) }
    signal.addEventListener('abort', cancel, { once: true })
    try {
      while (true) {
        signal.throwIfAborted()
        const { done, value } = await reader.read()
        if (done) break
        loaded += value.byteLength
        onProgress({ loaded, total: file.size })
      }
      signal.throwIfAborted()
      const item = { id: replaceId || operationId, name: file.name, type: file.type, size: file.size, category }
      files.current.set(item.id, file)
      setAttachments(current => [...current.filter(row => row.id !== item.id), item])
      return item
    } finally { signal.removeEventListener('abort', cancel); reader.releaseLock() }
  }
  const adapter = {
    upload: (file, options) => store(file, options),
    replace: (id, file, options) => store(file, options, id),
    read: async (id, { signal } = {}) => {
      signal?.throwIfAborted()
      const file = files.current.get(id)
      if (!file) throw new Error('Sample attachment unavailable.')
      return file
    },
    remove: async (id, { signal }) => { signal.throwIfAborted(); files.current.delete(id); setAttachments(current => current.filter(item => item.id !== id)) },
  }
  return <FileUploader attachments={attachments} adapter={adapter} categories={categories} readOnly={readOnly} localOnly />
}
