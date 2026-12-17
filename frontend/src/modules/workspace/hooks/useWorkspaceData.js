import { useEffect, useState } from 'react'
import { useDevice } from '../../../components/device/useDevice.js'
import { useReconnect } from '../../../components/device/useReconnect.js'
import { getOrganisationWorkspace } from '../services/workspace.service.js'

export function useWorkspaceData(organisationId, { adminPreview = false } = {}) {
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const { isOnline } = useDevice()
  const loaded = result?.organisationId === organisationId && Boolean(result?.workspace)

  useEffect(() => {
    if (!organisationId || !loaded || !isOnline) return
    const refresh = () => setAttempt(previous => previous + 1)
    window.addEventListener('focus', refresh)
    return () => window.removeEventListener('focus', refresh)
  }, [loaded, organisationId, isOnline])

  useEffect(() => {
    if (!organisationId) return
    const controller = new AbortController()
    getOrganisationWorkspace(organisationId, controller.signal, { adminPreview }).then(
      workspace => {
        if (!controller.signal.aborted) setResult({ organisationId, workspace, attempt,
          status: workspace ? 'ready' : 'activation-required' })
      },
      error => {
        const status = error.status === 401 ? 'sign-in' : [403, 404].includes(error.status) ? 'forbidden' : 'unavailable'
        if (!controller.signal.aborted) setResult({ organisationId, status, attempt })
      },
    )
    return () => controller.abort()
  }, [adminPreview, organisationId, attempt])

  const current = result && result.organisationId === organisationId && (result.attempt === attempt || result.workspace) ? result : null
  const retry = () => setAttempt(previous => previous + 1)
  useReconnect(Boolean(organisationId && current && ['ready', 'unavailable'].includes(current.status)), retry)
  return { workspace: current?.workspace, status: current?.status, retry }
}
