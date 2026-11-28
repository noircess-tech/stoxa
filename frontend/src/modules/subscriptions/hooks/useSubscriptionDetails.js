import { useEffect, useState } from 'react'
import { getOrganisationWorkspace } from '../../organisation-dashboard/services/workspaceApi.js'

export function useSubscriptionDetails(organisationId) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!organisationId) return
    const controller = new AbortController()
    getOrganisationWorkspace(organisationId, controller.signal).then(
      workspace => {
        if (!controller.signal.aborted) setResult({ organisationId, attempt, workspace,
          status: workspace ? 'ready' : 'activation-required' })
      },
      error => {
        const status = error.status === 401 ? 'sign-in' : error.status === 403 ? 'forbidden' : 'unavailable'
        if (!controller.signal.aborted) setResult({ organisationId, attempt, status })
      },
    )
    return () => controller.abort()
  }, [organisationId, attempt])

  const current = result?.organisationId === organisationId && result?.attempt === attempt ? result : null
  return { workspace: current?.workspace, status: current?.status, retry: () => setAttempt(previous => previous + 1) }
}
