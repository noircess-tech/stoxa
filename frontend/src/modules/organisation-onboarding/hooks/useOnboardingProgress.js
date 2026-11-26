import { useEffect, useState } from 'react'
import { getOrganisationOnboarding } from '../services/organisationApi.js'

export function useOnboardingProgress(organisationId) {
  const [result, setResult] = useState(null)

  useEffect(() => {
    if (!organisationId) return
    const controller = new AbortController()

    getOrganisationOnboarding(organisationId, { signal: controller.signal }).then(
      progress => {
        if (!controller.signal.aborted) setResult({ organisationId, progress })
      },
      () => {
        if (!controller.signal.aborted) setResult({ organisationId, unavailable: true })
      },
    )

    return () => controller.abort()
  }, [organisationId])

  return result?.organisationId === organisationId ? result : null
}
