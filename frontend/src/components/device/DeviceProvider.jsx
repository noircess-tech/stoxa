import { useEffect, useMemo, useState } from 'react'
import { isNative } from '../../mobile/platform.js'
import { DeviceContext } from './useDevice.js'
export default function DeviceProvider({ children }) {
  const [isOnline, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    let active = true
    let nativeStatusSeen = false
    const update = () => { if (active && !nativeStatusSeen) setOnline(navigator.onLine) }
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    if (isNative) {
      import('@capacitor/network').then(({ Network }) => {
        const handle = Network.addListener('networkStatusChange', status => { nativeStatusSeen = true; if (active) setOnline(status.connected) })
        Network.getStatus().then(status => { if (active && !nativeStatusSeen) { nativeStatusSeen = true; setOnline(status.connected) } }).catch(() => {})
      }).catch(() => {})
    }
    return () => { active = false; window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  const value = useMemo(() => ({ isNative, isOnline, canScan: isNative || Boolean(navigator.mediaDevices?.getUserMedia), canUseCamera: isNative || Boolean(navigator.mediaDevices?.getUserMedia), canShare: isNative || Boolean(navigator.share) }), [isOnline])
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>
}
