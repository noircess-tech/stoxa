import { useEffect, useState } from 'react'
import { getOrganisationOnboarding } from '../services/organisationApi.js'

const pollIntervalMs = 2000

export function useOnboardingProgress(organisationId, { pollUntilComplete = false } = {}) {
  const [result, setResult] = useState(null)
  const [refresh, setRefresh] = useState(0)

  useEffect(() => {
    if (!organisationId) return
    const controller = new AbortController()

    let timer

    async function check() {
      try {
        const progress = await getOrganisationOnboarding(organisationId, { signal: controller.signal })
        if (controller.signal.aborted) return
        setResult({ organisationId, refresh, progress })
        if (pollUntilComplete && progress.nextStep !== 'COMPLETE') timer = window.setTimeout(check, pollIntervalMs)
      } catch {
        if (!controller.signal.aborted) setResult({ organisationId, refresh, unavailable: true })
      }
    }

    void check()
    return () => {
      controller.abort()
      window.clearTimeout(timer)
    }
  }, [organisationId, pollUntilComplete, refresh])

  const current = result?.organisationId === organisationId ? result : null
  return {
    progress: current?.progress,
    unavailable: current?.refresh === refresh && current.unavailable,
    checking: Boolean(organisationId && current?.refresh !== refresh),
    checkAgain: () => setRefresh(currentRefresh => currentRefresh + 1),
  }
}
