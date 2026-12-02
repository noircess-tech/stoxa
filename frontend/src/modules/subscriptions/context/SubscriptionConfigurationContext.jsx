import { createContext, useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { isOnboardingPreview, isSitePreview } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import {
  createCatalogue,
  cycles,
  emptyConfiguration,
  isSubscriptionConfiguration,
  reconcileConfiguration,
} from '../data/subscriptionConfiguration.js'
import { getConfigurationCatalogue } from '../services/configurationApi.js'
import {
  resetCapacityToIncluded,
  resolveCatalogue,
  switchPlanPreservingCapacity,
} from '../services/subscriptionPricingService.js'

export const SubscriptionConfigurationContext = createContext(null)
export const draftCatalogue = import.meta.env.DEV ? createCatalogue() : null
const storageKey = 'stoxa:subscription-configuration'

function readDraft() {
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey))
    const draft = stored?.draft
    if (!isSubscriptionConfiguration(draft)) return null
    return { draft, organisationId: stored.organisationId ?? null, identity: stored.identity ?? null }
  } catch {
    return null
  }
}

export function SubscriptionConfigurationProvider({ children }) {
  const { pathname } = useLocation()
  const { state: { organisation } } = useRegistration()
  const { state: { account } } = useAuth()
  const organisationId = organisation?.organisationId ?? null
  const identity = account?.email?.trim().toLowerCase() ?? null
  const [catalogue, setCatalogue] = useState()
  const [catalogueAttempt, setCatalogueAttempt] = useState(0)
  const [stored, setStored] = useState(readDraft)
  const [confirmation, setConfirmation] = useState(null)
  const [review, setReview] = useState(null)

  const hasDraftAccess = stored && (!stored.organisationId || (stored.organisationId === organisationId && stored.identity === identity))
  const draft = hasDraftAccess ? stored.draft : null
  const sample = Boolean(import.meta.env.DEV && (isSitePreview || isOnboardingPreview && draft))
  const active = Boolean(catalogue || sample)
  const activeCatalogue = catalogue ?? (sample ? draftCatalogue : null)
  const publicCatalogue = resolveCatalogue(catalogue)
  const billingCycle = cycles.includes(draft?.billingCycle) ? draft.billingCycle : 'MONTHLY'
  const catalogueRelevant = [publicPaths.pricing, publicPaths.industries, publicPaths.contact].includes(pathname) ||
    pathname === '/create-account' || pathname === '/verify-email' ||
    pathname === '/register-organisation' || pathname === '/choose-plan' || pathname.startsWith('/onboarding/')

  const catalogueLoading = catalogueRelevant && !isOnboardingPreview && catalogue === undefined
  const confirmedConfiguration = confirmation?.organisationId === organisationId && confirmation?.identity === identity ? confirmation.value : null
  const stagedReview = review?.organisationId === organisationId && review?.identity === identity ? review.value : null

  useEffect(() => {
    if (!catalogueRelevant || isOnboardingPreview) return
    const controller = new AbortController()
    getConfigurationCatalogue(controller.signal).then(value => {
      if (!controller.signal.aborted) setCatalogue(value)
    }, () => {
      if (!controller.signal.aborted) setCatalogue(null)
    })
    return () => controller.abort()
  }, [catalogueRelevant, catalogueAttempt])

  const retryCatalogue = useCallback(() => {
    setCatalogue(undefined)
    setCatalogueAttempt(current => current + 1)
  }, [])

  const saveDraft = useCallback((value, bind = true) => {
    const record = { draft: value, organisationId: bind ? organisationId : null, identity: bind ? identity : null }
    setStored(record)
    setConfirmation(null)
    setReview(null)
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(record))
    } catch {
      // Navigation retains the in-memory draft when storage is disabled.
    }
  }, [identity, organisationId])

  const setBillingCycle = useCallback((nextCycle, bind = false) => {
    if (!cycles.includes(nextCycle)) return
    const base = draft ?? emptyConfiguration(publicCatalogue.plans[0]?.code ?? 'STARTER', nextCycle)
    const next = reconcileConfiguration(publicCatalogue, { ...base, billingCycle: nextCycle })
    saveDraft(next, bind && Boolean(organisationId))
  }, [draft, organisationId, publicCatalogue, saveDraft])

  const changePlan = useCallback((planCode, bind = true) => {
    if (!draft) return
    const targetCatalogue = activeCatalogue ?? publicCatalogue
    saveDraft(switchPlanPreservingCapacity(targetCatalogue, draft, planCode), bind && Boolean(organisationId))
  }, [activeCatalogue, draft, organisationId, publicCatalogue, saveDraft])

  const resetCapacity = useCallback((bind = false) => {
    const base = draft ?? emptyConfiguration(publicCatalogue.plans[0]?.code ?? 'STARTER', billingCycle)
    saveDraft(resetCapacityToIncluded(publicCatalogue, base), bind && Boolean(organisationId))
  }, [billingCycle, draft, organisationId, publicCatalogue, saveDraft])

  const stageReview = useCallback(value => {
    setReview({ organisationId, identity, value })
  }, [identity, organisationId])

  const confirmQuote = useCallback(value => {
    setConfirmation({ organisationId, identity, value })
  }, [identity, organisationId])

  return (
    <SubscriptionConfigurationContext.Provider value={{
      catalogue, publicCatalogue, activeCatalogue, active, catalogueLoading, retryCatalogue, sample,
      draft, billingCycle, setBillingCycle, saveDraft, changePlan, resetCapacity,
      stagedReview, stageReview, confirmedConfiguration, confirmQuote,
    }}>
      {children}
    </SubscriptionConfigurationContext.Provider>
  )
}
