import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { needsSubscriptionCatalogue } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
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
  publishedCatalogue,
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
  const { plans, loadingPlans, plansError, retryPlans } = useSubscription()
  const organisationId = organisation?.organisationId ?? null
  const identity = account?.email?.trim().toLowerCase() ?? null
  const [serverCatalogue, setCatalogue] = useState()
  const [catalogueAttempt, setCatalogueAttempt] = useState(0)
  const [stored, setStored] = useState(readDraft)
  const [confirmation, setConfirmation] = useState(null)
  const [review, setReview] = useState(null)

  const hasDraftAccess = stored && (!stored.organisationId || (stored.organisationId === organisationId && stored.identity === identity))
  const draft = hasDraftAccess ? stored.draft : null
  const sample = Boolean(import.meta.env.DEV && (isSitePreview || isOnboardingPreview && draft))
  const catalogue = serverCatalogue?.enabled ? serverCatalogue : null
  const active = Boolean(catalogue || sample)
  const activeCatalogue = catalogue ?? (sample ? draftCatalogue : null)
  const trialVerificationAmount = serverCatalogue?.trialVerificationAmountMinor
  const publicTrialOffer = serverCatalogue?.trialOffer
  const baseCatalogue = useMemo(() => publishedCatalogue(plans, trialVerificationAmount, publicTrialOffer),
    [plans, trialVerificationAmount, publicTrialOffer])
  const publicCatalogue = activeCatalogue ?? baseCatalogue
  const billingCycle = cycles.includes(draft?.billingCycle) ? draft.billingCycle : 'MONTHLY'
  const catalogueRelevant = needsSubscriptionCatalogue(pathname)

  const catalogueLoading = catalogueRelevant && !isOnboardingPreview && serverCatalogue === undefined
  const publicCatalogueLoading = !sample && (catalogueLoading || (!publicCatalogue && loadingPlans))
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
    if (!publicCatalogue || !cycles.includes(nextCycle)) return
    const base = draft ?? emptyConfiguration(publicCatalogue.plans[0].code, nextCycle)
    const next = reconcileConfiguration(publicCatalogue, { ...base, billingCycle: nextCycle })
    saveDraft(next, bind && Boolean(organisationId))
  }, [draft, organisationId, publicCatalogue, saveDraft])

  const changePlan = useCallback((planCode, bind = true) => {
    if (!draft || !publicCatalogue) return
    saveDraft(switchPlanPreservingCapacity(publicCatalogue, draft, planCode), bind && Boolean(organisationId))
  }, [draft, organisationId, publicCatalogue, saveDraft])

  const resetCapacity = useCallback((bind = false) => {
    if (!publicCatalogue) return
    const base = draft ?? emptyConfiguration(publicCatalogue.plans[0].code, billingCycle)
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
      publicCatalogueLoading, plansError, retryPlans,
      draft, billingCycle, setBillingCycle, saveDraft, changePlan, resetCapacity,
      stagedReview, stageReview, confirmedConfiguration, confirmQuote,
    }}>
      {children}
    </SubscriptionConfigurationContext.Provider>
  )
}
