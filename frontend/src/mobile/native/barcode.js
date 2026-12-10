import { BarcodeScanner } from '@capacitor-mlkit/barcode-scanning'
import { BrowserMultiFormatReader } from '@zxing/browser'
import { isNative } from '../platform.js'

export async function scanBarcode({ video, signal } = {}) {
  signal?.throwIfAborted()
  if (isNative) {
    const support = await BarcodeScanner.isSupported()
    if (!support.supported) throw new Error('Barcode scanning is unavailable on this device.')
    let permission = await BarcodeScanner.checkPermissions()
    if (permission.camera !== 'granted') permission = await BarcodeScanner.requestPermissions()
    if (permission.camera !== 'granted') throw new Error('Camera permission is required.')
    const { barcodes } = await BarcodeScanner.scan()
    signal?.throwIfAborted()
    const code = barcodes[0]
    return code ? { value: code.rawValue, format: code.format } : null
  }
  if (!video || !navigator.mediaDevices?.getUserMedia) throw new Error('Camera preview is required. You can enter the barcode manually.')
  const reader = new BrowserMultiFormatReader()
  return new Promise((resolve, reject) => {
    let controls, finished = false
    const finish = (error, result) => {
      if (finished) return
      finished = true
      clearTimeout(timeout)
      signal?.removeEventListener('abort', abort)
      controls?.stop()
      if (error) reject(error); else resolve(result)
    }
    const abort = () => finish(signal.reason || new DOMException('Cancelled', 'AbortError'))
    const timeout = setTimeout(() => finish(null, null), 30000)
    signal?.addEventListener('abort', abort, { once: true })
    reader.decodeFromConstraints({ video: { facingMode: { ideal: 'environment' } }, audio: false }, video, (result, error, activeControls) => {
      controls = activeControls
      if (finished) { controls.stop(); return }
      if (result) finish(null, { value: result.getText(), format: String(result.getBarcodeFormat()) })
    }).then(value => { controls = value; if (finished) controls.stop() }).catch(error => finish(error))
  })
}
