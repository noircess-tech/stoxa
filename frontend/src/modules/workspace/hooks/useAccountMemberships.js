import { createContext, useContext, useEffect, useState } from 'react'
import { useReconnect } from '../../../components/device/useReconnect.js'
import { getJson } from '../../../services/apiClient.js'
import { AuthContext } from '../../../context/AuthContext.jsx'
import { isOnboardingPreview } from '../../onboarding-preview/previewConfig.js'
import { useWorkspace } from './useWorkspace.js'

export const AccountMembershipsContext = createContext(null)

export function useAccountMembershipsState(enabled) {
  const { demo } = useWorkspace()
  const { state: { csrfToken, accountKey, signInSession } = {} } = useContext(AuthContext) ?? {}
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const canLoad = enabled && !demo && !isOnboardingPreview && Boolean(csrfToken && accountKey) && signInSession?.sessionKind !== 'SETUP'

  useEffect(() => {
    if (!canLoad) return
    const controller = new AbortController()
    const signal = controller.signal
    getJson('/api/auth/organisation/memberships', { signal, cache: 'no-store', sessionRequired: true })
      .then(async response => {
        if (!response.ok) throw new Error()
        const body = await response.json()
        if (!Array.isArray(body?.memberships)) throw new Error()
        const memberships = body.memberships.filter(item => typeof item?.organisation?.id === 'string' &&
          typeof item.organisation.name === 'string' && typeof item.status === 'string')
        if (!signal.aborted) setResult({ accountKey, attempt, memberships })
      })
      .catch(() => {
        if (!signal.aborted) setResult({ accountKey, attempt, error: true })
      })
    return () => controller.abort()
  }, [accountKey, attempt, canLoad])

  const current = canLoad && result?.accountKey === accountKey && result.attempt === attempt ? result : null
  const retry = () => setAttempt(value => value + 1)
  useReconnect(Boolean(canLoad && current), retry)
  return { memberships: current?.memberships ?? [], error: current?.error,
    loading: canLoad && !current, retry }
}

export function useAccountMemberships() {
  return useContext(AccountMembershipsContext)
}
