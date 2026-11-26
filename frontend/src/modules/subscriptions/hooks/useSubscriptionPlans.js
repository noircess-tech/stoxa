import { useEffect, useState } from 'react'
import { listSubscriptionPlans } from '../services/subscriptionApi.js'

const emptyCatalogue = []

export function useSubscriptionPlans(organisationId) {
  const [request, setRequest] = useState(0)
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!organisationId) return
    const controller = new AbortController()

    listSubscriptionPlans({ signal: controller.signal }).then(
      plans => {
        if (!controller.signal.aborted) setResult({ organisationId, request, plans })
      },
      () => {
        if (!controller.signal.aborted) setResult({
          organisationId, request, error: 'We couldn’t load the subscription plans.',
        })
      },
    )

    return () => controller.abort()
  }, [organisationId, request])

  const current = result?.organisationId === organisationId && result?.request === request ? result : null
  return {
    plans: current?.plans ?? emptyCatalogue,
    loadingPlans: Boolean(organisationId && !current),
    plansError: current?.error ?? '',
    retryPlans: () => setRequest(attempt => attempt + 1),
  }
}
