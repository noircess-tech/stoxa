import { Camera, CameraResultType, CameraSource } from '@capacitor/camera'
export async function capturePhoto({ gallery = false } = {}) {
  const photo = await Camera.getPhoto({ source: gallery ? CameraSource.Photos : CameraSource.Camera, resultType: CameraResultType.Uri, quality: 85, correctOrientation: true, saveToGallery: false })
  if (!photo.webPath) throw new Error('Photo is unavailable.')
  const response = await fetch(photo.webPath)
  if (!response.ok) throw new Error('Unable to read photo.')
  const blob = await response.blob()
  return new File([blob], 'photo.' + (photo.format || 'jpeg'), { type: blob.type })
}
