import { registerPlugin } from '@capacitor/core'
import { isNative } from '../platform.js'
const Scanner = registerPlugin('StoxaBarcodeScanner')
export async function scanBarcode() {
  if (isNative) {
    const result = await Scanner.scan()
    return result.value ? { value: result.value, format: result.format } : null
  }
  if (!navigator.mediaDevices?.getUserMedia || !window.BarcodeDetector) throw new Error('Camera scanning is unavailable. Enter the barcode manually.')
  const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
  try {
    const video = document.createElement('video')
    video.srcObject = stream
    video.playsInline = true
    video.muted = true
    await video.play()
    const detector = new window.BarcodeDetector()
    const deadline = Date.now() + 15000
    while (Date.now() < deadline) {
      const [code] = await detector.detect(video)
      if (code) return { value: code.rawValue, format: code.format }
      await new Promise(resolve => setTimeout(resolve, 200))
    }
    return null
  } finally { stream.getTracks().forEach(track => track.stop()) }
}
