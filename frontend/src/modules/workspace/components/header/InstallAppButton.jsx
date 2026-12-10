import { useEffect, useState } from 'react'
import { Download } from 'lucide-react'

let pendingPrompt = null
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault()
    pendingPrompt = event
    window.dispatchEvent(new Event('stoxa-install-ready'))
  })
  window.addEventListener('appinstalled', () => {
    pendingPrompt = null
    window.dispatchEvent(new Event('stoxa-install-ready'))
  })
}

export default function InstallAppButton() {
  const [available, setAvailable] = useState(Boolean(pendingPrompt))
  useEffect(() => {
    const update = () => setAvailable(Boolean(pendingPrompt))
    window.addEventListener('stoxa-install-ready', update)
    update()
    return () => window.removeEventListener('stoxa-install-ready', update)
  }, [])
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone || window.Capacitor?.isNativePlatform?.()
  const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
  if (standalone || (!available && !ios)) return null
  async function install() {
    if (!pendingPrompt) {
      if (ios) window.alert('In Safari, open Share, then Add to Home Screen.')
      return
    }
    const prompt = pendingPrompt
    pendingPrompt = null
    setAvailable(false)
    try { await prompt.prompt() } catch { /* Browser may withdraw the prompt. */ }
  }
  return <button type="button" onClick={install} aria-label="Install app" title="Install app" className="inline-flex min-h-10 items-center gap-2 rounded-lg px-2 text-sm text-body hover:bg-black/5 dark:hover:bg-white/10">
    <Download size={18} aria-hidden="true" /><span className="hidden lg:inline">Install app</span>
  </button>
}
