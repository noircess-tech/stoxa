import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
export async function capturePhoto({ gallery = false } = {}) {
  const photo = await Camera.getPhoto({ source: gallery ? CameraSource.Photos : CameraSource.Camera, resultType: CameraResultType.Uri, quality: 80, width: 1024, height: 1024, correctOrientation: true, saveToGallery: false })
  if (!photo.webPath) throw new Error('Photo is unavailable.')
  const response = await fetch(photo.webPath)
  if (!response.ok) throw new Error('Unable to read photo.')
  const blob = await response.blob()
  const format = String(photo.format || 'jpeg').toLowerCase()
  const types = { jpeg: 'image/jpeg', jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' }
  const type = blob.type.startsWith('image/') ? blob.type : types[format]
  if (!type || !Object.values(types).includes(type) || blob.size > 2 * 1024 * 1024) throw new Error('Choose a JPG, PNG or WebP image smaller than 2 MB.')
  return new File([blob], 'photo.' + (format === 'jpg' ? 'jpeg' : format), { type })
}
