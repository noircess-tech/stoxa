import { useEffect, useState } from 'react'
import { listSubscriptionPlans } from '../services/subscriptionApi.js'

const emptyCatalogue = []

export function useSubscriptionPlans(enabled) {
  const [request, setRequest] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()

    listSubscriptionPlans({ signal: controller.signal }).then(
      plans => {
        if (!controller.signal.aborted) setResult({ request, plans })
      },
      () => {
        if (!controller.signal.aborted) setResult({
          request, error: 'We couldn’t load the subscription plans.',
        })
      },
    )

    return () => controller.abort()
  }, [enabled, request])

  const current = result?.request === request ? result : null
  return {
    plans: current?.plans ?? emptyCatalogue,
    loadingPlans: enabled && !current,
    plansError: current?.error ?? '',
    retryPlans: () => setRequest(attempt => attempt + 1),
  }
}
