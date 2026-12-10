import { useEffect, useRef } from 'react'
import { useDevice } from './useDevice.js'

// Revalidate reads only. Never queue or replay a write after reconnecting.
export function useReconnect(enabled, retry) {
  const { isOnline } = useDevice()
  const previous = useRef(isOnline)
  const callback = useRef(retry)
  callback.current = retry
  useEffect(() => {
    const reconnected = previous.current === false && isOnline === true
    previous.current = isOnline
    if (enabled && reconnected) callback.current()
  }, [enabled, isOnline])
}
