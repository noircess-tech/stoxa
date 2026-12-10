import { createRoot } from 'react-dom/client'
import { useRef, useState } from 'react'
import DeviceProvider from '../../src/components/device/DeviceProvider.jsx'
import FileUploader from '../../src/components/device/FileUploader.jsx'
import '../../src/index.css'
import '../../src/mobile/mobile.css'

function Fixture() {
  const [attachments, setAttachments] = useState([])
  const attempts = useRef(new Map())
  const adapter = {
    async upload(file, { signal, operationId, onProgress, category }) {
      signal.throwIfAborted()
      const attempt = (attempts.current.get(operationId) || 0) + 1
      attempts.current.set(operationId, attempt)
      onProgress({ loaded: 1, total: 4 })
      if (attempt === 1) throw new Error('Test transport failed')
      if (attempt === 2) await new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true })
      })
      signal.throwIfAborted()
      onProgress({ loaded: 4, total: 4 })
      const attachment = { id: operationId, name: file.name, type: file.type, size: file.size, category }
      setAttachments(current => [...current, attachment])
      return attachment
    },
  }
  return <DeviceProvider><main className="p-5"><FileUploader attachments={attachments} adapter={adapter}/></main></DeviceProvider>
}

createRoot(document.getElementById('root')).render(<Fixture />)
