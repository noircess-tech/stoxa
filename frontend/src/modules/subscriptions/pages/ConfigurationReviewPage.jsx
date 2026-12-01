import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import FormError from '../../../components/forms/FormError.jsx'
import StepNavigation from '../../../components/navigation/StepNavigation.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Checkbox from '../../../components/ui/Checkbox.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useSubscription } from '../../../context/SubscriptionContext.jsx'
import { ModuleGlyph } from '../../landing/components/ModuleIcon.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import WorkspaceIcon from '../../workspace/components/WorkspaceIcon.jsx'
import ConfigurationTotals from '../components/ConfigurationTotals.jsx'
import { calculateConfiguration, emptyConfiguration, reconcileConfiguration } from '../data/subscriptionConfiguration.js'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { loadConfiguration, requestConfiguration, validConfigurationQuote } from '../services/configurationApi.js'

export default function ConfigurationReviewPage() {
  const { activeCatalogue, draft, sample, stagedReview, confirmQuote } = useSubscriptionConfiguration()
  const { state: { organisation } } = useRegistration()
  const { state: { csrfToken } } = useAuth()
  const { selectedPlan, billingCycle, trialOffer } = useSubscription()
  const navigate = useNavigate()
  const [loaded, setLoaded] = useState(null)
  const [error, setError] = useState('')
  const [acceptedQuoteId, setAcceptedQuoteId] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const pending = useRef(false)
  const organisationId = organisation.organisationId
  const serverState = stagedReview ?? loaded?.value
  const current = serverState?.draft ?? draft ?? emptyConfiguration(selectedPlan.code, billingCycle)
  const configuration = reconcileConfiguration(activeCatalogue, { ...current, billingCycle }, selectedPlan.code)
  const calculation = calculateConfiguration(activeCatalogue, configuration)
  const quote = validConfigurationQuote(serverState?.quote, configuration) &&
    serverState.quote.arrangement === (trialOffer ? 'ENTERPRISE_TRIAL' : 'PAID') ? serverState.quote : null
  const loading = !sample && !stagedReview && !loaded
  const includedModules = activeCatalogue.modules.filter(module => calculation.includedModuleCodes.includes(module.code))
  const selectedAddons = [
    ...calculation.moduleLines.map(line => ({ ...line,
      amountMinor: quote?.breakdown.moduleLines.find(item => item.id === line.id)?.amountMinor ?? line.amountMinor,
    })),
    ...calculation.capacityLines.filter(line => line.quantity > 0).map(line => ({ ...line,
      amountMinor: quote?.breakdown.capacityLines.find(item => item.key === line.key)?.amountMinor ?? line.amountMinor,
    })),
  ]
  const period = billingCycle === 'ANNUAL' ? 'year' : 'month'
  const accepted = Boolean(quote && acceptedQuoteId === quote.id)

  useEffect(() => {
    if (sample || stagedReview) return
    const controller = new AbortController()
    loadConfiguration(organisationId, controller.signal).then(value => {
      if (!controller.signal.aborted) setLoaded({ value })
    }, failure => {
      if (!controller.signal.aborted) setLoaded({ error: failure.message })
    })
    return () => controller.abort()
  }, [organisationId, sample, stagedReview])

  async function submit(event) {
    event.preventDefault()
    if (!accepted || !quote || pending.current) return
    pending.current = true
    setConfirming(true)
    setError('')
    try {
      const result = await requestConfiguration(organisationId, csrfToken, {
        action: 'confirm', quoteId: quote.id, termsVersion: quote.termsVersion, accepted: true,
      })
      if (result?.stage !== 'PAYMENT' || result.quote?.id !== quote.id ||
          !validConfigurationQuote(result.quote, configuration) || result.quote.amountDueMinor !== quote.amountDueMinor ||
          result.quote.termsVersion !== quote.termsVersion || result.quote.arrangement !== quote.arrangement ||
          !Number.isFinite(Date.parse(result.quote.consent?.confirmedAt))) {
        throw new Error('The server did not confirm this quote. Review your subscription again.')
      }
      confirmQuote(result.quote)
      navigate(registrationPaths.checkout)
    } catch (failure) {
      setError(failure.message)
    } finally {
      pending.current = false
      setConfirming(false)
    }
  }

  return (
    <>
      <h1 tabIndex={-1}>Review your subscription.</h1>
      <p className="page-intro">Check your organisation details and subscription total before payment.</p>
      <form className="mt-6 space-y-5" onSubmit={submit}>
        <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="min-w-0 space-y-4">
            <Card as="section" surface="inset">
              <h2 className="text-lg font-bold text-heading">Organisation</h2>
              <dl className="mt-3 space-y-1.5 text-sm">
                {[['Name', organisation.name], ['Business email', organisation.businessEmail], ['Type', organisation.type], ['Country', organisation.countryCode]]
                  .filter(([, value]) => value).map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-3">
                      <dt>{label}</dt><dd className="wrap-anywhere text-right font-semibold text-heading">{value}</dd>
                    </div>
                  ))}
              </dl>
            </Card>
            <Card as="section" surface="inset" aria-labelledby="review-modules">
              <h2 id="review-modules" className="text-lg font-bold tracking-tight text-heading">Included modules</h2>
              <ul className="mt-3 grid gap-2 min-[380px]:grid-cols-2">
                {includedModules.map(module => (
                  <li key={module.code} className="flex min-w-0 items-center gap-2 rounded-lg border border-accent/20 bg-panel/45 px-2 py-2.5 sm:gap-3 sm:px-3">
                    <span className="grid size-8 shrink-0 place-items-center rounded-md bg-surface text-heading">
                      <ModuleGlyph icon={module.icon} />
                    </span>
                    <span className="min-w-0 text-sm leading-snug font-semibold text-heading">{module.name}</span>
                  </li>
                ))}
              </ul>
            </Card>
            {selectedAddons.length > 0 && (
              <Card as="section" surface="inset" aria-labelledby="review-addons">
                <h2 id="review-addons" className="text-lg font-bold tracking-tight text-heading">Selected add-ons</h2>
                <ul className="mt-2 divide-y divide-accent/20">
                  {selectedAddons.map(line => (
                    <li key={line.id} className="flex items-center justify-between gap-3 py-2.5 last:pb-0">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="grid size-8 shrink-0 place-items-center rounded-md bg-panel text-heading">
                          {line.key === 'branches' ? <WorkspaceIcon name="organisation" /> : <ModuleGlyph icon={line.icon} />}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm leading-snug font-semibold text-heading">{line.name}</p>
                          <p className="mt-0.5 text-xs">{line.quantity > 0 ? 'Quantity ' + line.quantity : 'Module add-on'}</p>
                        </div>
                      </div>
                      <p className="shrink-0 text-right text-sm font-semibold text-heading tabular-nums">
                        <span className="block">{formatKes(line.amountMinor)}</span>
                        <span className="mt-0.5 block text-xs font-normal text-body">per {period}</span>
                      </p>
                    </li>
                  ))}
                </ul>
              </Card>
            )}
          </div>
          <div className="min-w-0 xl:sticky xl:top-5">
            <ConfigurationTotals catalogue={activeCatalogue} calculation={quote?.breakdown ?? calculation} quote={quote}>
              {trialOffer && <div className="space-y-2 text-sm">
                <p className="font-semibold text-heading">{trialOffer.durationMonths}-month trial</p>
                <p>{trialOffer.terms.renewal}</p>
                <p>{trialOffer.terms.cancellation}</p>
                {calculation.moduleMinor + calculation.capacityMinor > 0 && <p>Paid add-on billing during a trial is awaiting approval.</p>}
              </div>}
              {loading && <Spinner label="Checking your subscription quote" />}
              {!loading && !quote && <p className="text-sm" role="status">
                {sample ? 'This is a local estimate. Payment requires a backend-confirmed quote.' :
                  loaded?.error || serverState?.issues?.join(' ') || 'A current quote is required. Edit your configuration and review it again.'}
              </p>}
            </ConfigurationTotals>
          </div>
        </div>
        {quote && <label className="public-inset flex items-start gap-3 rounded-control p-4 text-sm">
          <Checkbox checked={accepted} disabled={confirming} onChange={event => setAcceptedQuoteId(event.target.checked ? quote.id : null)} />
          <span>I confirm the quoted subscription and agree to the recurring billing terms shown above.</span>
        </label>}
        <FormError>{error}</FormError>
        <StepNavigation>
          {!confirming && <Button variant="secondary" to={registrationPaths.configuration}>Edit subscription</Button>}
          <Button type="submit" disabled={!quote || !accepted || confirming}>
            {confirming ? 'Confirming quote…' : 'Continue to Payment'}
          </Button>
        </StepNavigation>
      </form>
    </>
  )
}
