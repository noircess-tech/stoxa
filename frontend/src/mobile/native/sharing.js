import { Share } from '@capacitor/share'
import { isNative } from '../platform.js'
export async function shareContent({ title, text, url, files = [] }) {
  if (isNative) return Share.share({ title, text, url, files })
  if (files.length) throw new Error('Native file sharing is unavailable in this browser.')
  if (!navigator.share) throw new Error('Sharing is unavailable in this browser.')
  return navigator.share({ title, text, url })
}
