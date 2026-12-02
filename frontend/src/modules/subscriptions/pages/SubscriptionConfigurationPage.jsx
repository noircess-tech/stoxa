import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import FormError from '../../../components/forms/FormError.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Modal from '../../../components/ui/Modal.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import IncludedModulesCard, { usePublishedPlanModules } from '../components/IncludedModulesCard.jsx'
import ModuleAddonPicker from '../components/ModuleAddonPicker.jsx'
import PlanConfigurationStudio from '../components/PlanConfigurationStudio.jsx'
import { calculateConfiguration, emptyConfiguration, reconcileConfiguration } from '../data/subscriptionConfiguration.js'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { loadConfiguration, requestConfiguration } from '../services/configurationApi.js'
import { publishedCatalogue } from '../services/subscriptionPricingService.js'

export default function SubscriptionConfigurationPage({ preferredPlan }) {
  const { activeCatalogue, publicCatalogueLoading } = useSubscriptionConfiguration()
  if (publicCatalogueLoading) return (
    <>
      <h1 tabIndex={-1}>Configure your subscription</h1>
      <Spinner className="mt-4" label="Loading subscription configuration" />
    </>
  )
  return activeCatalogue ? <ConfiguredSubscription /> : <PublishedSubscription preferredPlan={preferredPlan} />
}

function PublishedSubscription({ preferredPlan }) {
  const { selectedPlan, billingCycle, trialOffer } = useSubscription()
  const includedModules = usePublishedPlanModules()
  const catalogue = publishedCatalogue([{
    ...selectedPlan,
    moduleCodes: includedModules.map(module => module.code),
    modules: includedModules.map(module => module.name),
  }])

  return (
    <>
      <PlanConfigurationStudio
        catalogue={catalogue}
        configuration={emptyConfiguration(selectedPlan.code, billingCycle)}
        heading="Configure your subscription"
        headingAs="h1"
        description={`Review the capacity and modules included with ${selectedPlan.name}.`}
        lockPlanAndCycle
        trial={Boolean(trialOffer)}
        summaryFooterNote="The final amount is confirmed at checkout."
        moduleControls={(
          <div className="space-y-4 border-t border-accent/15 pt-5">
            <IncludedModulesCard includedModules={includedModules} />
            <p className="text-sm leading-relaxed">Module and capacity add-ons are currently unavailable. You can continue with your selected plan.</p>
          </div>
        )}
      />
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
      <PlanConfigurationStudio
        catalogue={activeCatalogue}
        configuration={configuration}
        heading="Make STOXA yours."
        headingAs="h1"
        description="Add business modules or adjust the capacity you need for your team and locations. Add-ons are optional."
        lockPlanAndCycle
        showWarehouses
        trial={Boolean(trialOffer)}
        disabled={pending}
        onChange={saveDraft}
        summaryFooterNote={sample
          ? 'This is a local estimate. Payment requires a backend-confirmed quote.'
          : 'You’ll review a confirmed quote before payment.'}
        moduleControls={(
          <ModuleAddonPicker
            catalogue={activeCatalogue}
            configuration={configuration}
            trial={Boolean(trialOffer)}
            disabled={pending}
            onChange={next => saveDraft(reconcileConfiguration(activeCatalogue, next))}
          />
        )}
      />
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
