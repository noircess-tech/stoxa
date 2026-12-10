import { useEffect, useState } from 'react'
import { App } from '@capacitor/app'
import { Network } from '@capacitor/network'
import { useNavigate } from 'react-router-dom'
import { isNative } from '../platform.js'
export default function MobileLifecycle() {
  const navigate = useNavigate()
  const [online, setOnline] = useState(true)
  useEffect(() => {
    if (!isNative) return
    let active = true
    const handles = [
      App.addListener('backButton', ({ canGoBack }) => { if (canGoBack) navigate(-1) }),
      Network.addListener('networkStatusChange', status => { if (active) setOnline(status.connected) }),
    ]
    Network.getStatus().then(status => { if (active) setOnline(status.connected) }).catch(() => {})
    return () => { active = false; handles.forEach(handle => handle.then(value => value.remove()).catch(() => {})) }
  }, [navigate])
  return online ? null : <div role="status" className="fixed inset-x-0 bottom-0 z-50 bg-amber-900 p-2 text-center text-sm text-white">No internet connection. Reconnect to continue.</div>
}
