import { useCallback, useEffect, useState } from 'react'

export function useAccessResource(loader, deps = []) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    Promise.resolve()
      .then(() => loader({ signal: controller.signal }))
      .then(result => { if (!controller.signal.aborted) setData(result) })
      .catch(err => { if (!controller.signal.aborted) setError(err?.message || 'We could not load this information.') })
      .finally(() => { if (!controller.signal.aborted) setLoading(false) })
    return () => controller.abort()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, attempt])

  const refresh = useCallback(() => setAttempt(n => n + 1), [])
  return { data, setData, loading, error, refresh }
}

export default useAccessResource
