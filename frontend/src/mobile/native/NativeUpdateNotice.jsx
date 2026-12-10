import { useEffect, useState } from 'react'
import { Capacitor } from '@capacitor/core'
import { App } from '@capacitor/app'
import { releaseUrl, readStoreUpdate } from './updatePolicy.js'
import { isNative } from '../platform.js'
import { useDevice } from '../../components/device/useDevice.js'

export default function NativeUpdateNotice() {
  const [update, setUpdate] = useState(null), [dismissed, setDismissed] = useState(null)
  const { isOnline } = useDevice()
  useEffect(() => {
    if (!isNative || !isOnline || !import.meta.env.VITE_MOBILE_RELEASE_URL) return
    let active = true, request, lastCheck = 0
    async function check() {
      if (request || Date.now() - lastCheck < 300000) return
      lastCheck = Date.now()
      const controller = new AbortController()
      request = controller
      try {
        const endpoint = releaseUrl(import.meta.env.VITE_MOBILE_RELEASE_URL, import.meta.env.VITE_API_URL)
        const info = await App.getInfo()
        const response = await fetch(endpoint, { credentials: 'omit', redirect: 'error', cache: 'no-store', signal: AbortSignal.any([controller.signal, AbortSignal.timeout(8000)]) })
        if (!response.ok) return
        const manifest = await response.json()
        if (active && !controller.signal.aborted) setUpdate(readStoreUpdate(manifest, Capacitor.getPlatform(), info.version))
      } catch { /* Never block app access when a release feed is unavailable. */ }
      finally { request = null }
    }
    void check()
    window.addEventListener('stoxa:foreground', check)
    return () => { active = false; request?.abort(); window.removeEventListener('stoxa:foreground', check) }
  }, [isOnline])
  if (!update || dismissed === update.version) return null
  return <aside aria-label="Application update" className="stoxa-update-notice fixed inset-x-3 z-40 rounded-panel border border-(--workspace-line) bg-surface p-3 text-sm text-heading shadow-lg">
    <p>A new STOXA version ({update.version}) is available.</p>
    <div className="mt-2 flex flex-wrap gap-2"><a href={update.url} target="_blank" rel="noopener noreferrer" className="workspace-button-secondary inline-flex min-h-11 items-center rounded-control border px-3">Open app store</a><button type="button" className="min-h-11 px-3" onClick={() => setDismissed(update.version)}>Later</button></div>
  </aside>
}
