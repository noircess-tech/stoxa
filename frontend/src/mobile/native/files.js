import { Filesystem, Directory } from '@capacitor/filesystem'
import { isNative } from '../platform.js'
export async function saveTemporaryFile(blob, filename) {
  if (!(blob instanceof Blob)) throw new TypeError('Expected a file or Blob.')
  if (!blob.size || blob.size > 25 * 1024 * 1024) throw new Error('Files must be non-empty and no larger than 25 MB.')
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,127}$/.test(filename) || filename.includes('..')) throw new Error('Invalid filename.')
  if (!isNative) {
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url; link.download = filename
    document.body.append(link)
    try { link.click() } finally { link.remove() }
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    return null
  }
  const data = await new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = reject
    reader.onload = () => resolve(String(reader.result).split(',')[1])
    reader.readAsDataURL(blob)
  })
  const path = 'stoxa-' + crypto.randomUUID() + '-' + filename
  const result = await Filesystem.writeFile({ path, data, directory: Directory.Cache })
  return { uri: result.uri, remove: () => Filesystem.deleteFile({ path, directory: Directory.Cache }) }
}
