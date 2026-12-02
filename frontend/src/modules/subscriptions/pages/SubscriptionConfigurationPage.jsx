import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormError from '../../../components/forms/FormError.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import ConfigurationControls from '../components/ConfigurationControls.jsx'
import ConfigurationTotals from '../components/ConfigurationTotals.jsx'
import IncludedModulesCard, { usePublishedPlanModules } from '../components/IncludedModulesCard.jsx'
import { calculateConfiguration, emptyConfiguration, reconcileConfiguration } from '../data/subscriptionConfiguration.js'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { loadConfiguration, requestConfiguration } from '../services/configurationApi.js'

export default function SubscriptionConfigurationPage({ preferredPlan }) {
  const { activeCatalogue } = useSubscriptionConfiguration()
  return activeCatalogue ? <ConfiguredSubscription /> : <PublishedSubscription preferredPlan={preferredPlan} />
}

function PublishedSubscription({ preferredPlan }) {
  const { selectedPlan } = useSubscription()
  const includedModules = usePublishedPlanModules()

  return (
    <>
      <h1 tabIndex={-1}>Configure your subscription</h1>
      <p className="page-intro">Review the capacity and modules included with {selectedPlan.name}.</p>
      <div className="mt-6 grid items-start gap-4 lg:grid-cols-2">
        <IncludedModulesCard includedModules={includedModules} />
        <Card as="section" surface="inset" className="space-y-4" aria-labelledby="available-add-ons">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 id="available-add-ons" className="text-lg font-bold text-heading">Add-ons</h2>
            <span className="text-sm tabular-nums">{selectedPlan.includedUsers} users included</span>
          </div>
          <p className="text-sm leading-relaxed">Module and capacity add-ons are currently unavailable. You can continue with your selected plan.</p>
        </Card>
      </div>
      <StepNavigation backTo={withPreferredPlan(registrationPaths.billing, preferredPlan?.code)}>
        <Button to={withPreferredPlan(registrationPaths.planReview, preferredPlan?.code)}>Continue to Review</Button>
      </StepNavigation>
    </>
  )
}

function ConfiguredSubscription() {
  const { activeCatalogue, draft, saveDraft, sample, stageReview } = useSubscriptionConfiguration()
  const { selectedPlan, billingCycle, trialOffer } = useSubscription()
  const { state: { organisation } } = useRegistration()
  const { state: { csrfToken } } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)
  const [skipConfirm, setSkipConfirm] = useState(false)
  const [restored, setRestored] = useState(null)
  const [restoreAttempt, setRestoreAttempt] = useState(0)
  const locked = useRef(false)
  const organisationId = organisation.organisationId
  const base = emptyConfiguration(selectedPlan.code, billingCycle)
  const savedDraft = restored?.draft
  const applicableDraft = savedDraft?.planCode === selectedPlan.code && savedDraft.billingCycle === billingCycle ? savedDraft : null
  const configuration = reconcileConfiguration(activeCatalogue, { ...(draft ?? applicableDraft ?? base), billingCycle }, selectedPlan.code)
  const calculation = calculateConfiguration(activeCatalogue, configuration)
  const checkoutBlocked = !sample && calculation.gates.length > 0
  const baseBlocked = !sample && calculateConfiguration(activeCatalogue, base).gates.length > 0
  const hasAddons = configuration.moduleAddons.length > 0 || Object.values(configuration.capacity).some(quantity => quantity > 0)

  useEffect(() => {
    if (draft || sample) return
    const controller = new AbortController()
    loadConfiguration(organisationId, controller.signal).then(value => {
      if (!controller.signal.aborted) setRestored({ draft: value?.draft })
    }, failure => {
      if (!controller.signal.aborted) setRestored({ error: failure.message })
    })
    return () => controller.abort()
  }, [draft, organisationId, restoreAttempt, sample])

  async function continueToReview(next) {
    if (locked.current || (!sample && calculateConfiguration(activeCatalogue, next).gates.length)) return
    locked.current = true
    setPending(true)
    setError('')
    saveDraft(next)
    try {
      if (!sample) {
        const result = await requestConfiguration(organisationId, csrfToken, {
          action: 'configure', configuration: next,
        })
        if (!result || result.stage !== 'REVIEW') throw new Error('The server did not acknowledge the subscription configuration.')
        stageReview(result)
      }
      navigate(registrationPaths.planReview)
    } catch (failure) {
      setError(failure.message)
    } finally {
      locked.current = false
      setPending(false)
    }
  }

  if (!sample && !draft && (!restored || restored.error)) return (
    <>
      <h1 tabIndex={-1}>Subscription configuration</h1>
      {restored?.error ? <>
        <FormError className="mt-4">{restored.error}</FormError>
        <Button className="mt-4" onClick={() => {
          setRestored(null)
          setRestoreAttempt(attempt => attempt + 1)
        }}>Try again</Button>
      </> : <Spinner className="mt-4" label="Loading your saved configuration" />}
    </>
  )

  return (
    <>
      <h1 tabIndex={-1}>Make STOXA yours.</h1>
      <p className="page-intro">Extend your subscription with business applications and operational capacity.</p>
      <div className="mt-6 grid min-w-0 items-start gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
        <fieldset disabled={pending} className="min-w-0">
          <ConfigurationControls catalogue={activeCatalogue} configuration={configuration} calculation={calculation} trial={Boolean(trialOffer)}
            onChange={next => saveDraft(reconcileConfiguration(activeCatalogue, next))} />
        </fieldset>
        <div className="min-w-0 xl:sticky xl:top-5">
          <ConfigurationTotals catalogue={activeCatalogue} calculation={calculation} />
        </div>
      </div>
      <p className="mt-5 text-sm">Add-ons are optional.</p>
      <FormError className="mt-3">{error || calculation.issues.join(' ') ||
        (checkoutBlocked ? 'Checkout is unavailable for this configuration.' : '')}</FormError>
      <StepNavigation backTo={pending ? undefined : registrationPaths.billing}>
        <Button variant="secondary" disabled={pending || baseBlocked} onClick={() => hasAddons ? setSkipConfirm(true) : continueToReview(base)}>
          Skip Configuration
        </Button>
        <Button disabled={pending || checkoutBlocked || calculation.issues.length > 0} onClick={() => continueToReview(configuration)}>
          {pending ? 'Saving configuration…' : 'Continue to Review'}
        </Button>
      </StepNavigation>
      <Modal open={skipConfirm} title="Skip add-on configuration?" onClose={() => setSkipConfirm(false)}>
        <p className="text-sm">This clears your selected add-ons and keeps the plan and billing cycle you chose.</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => setSkipConfirm(false)}>Keep my add-ons</Button>
          <Button onClick={() => { setSkipConfirm(false); void continueToReview(base) }}>Clear add-ons and continue</Button>
        </div>
      </Modal>
    </>
  )
}
