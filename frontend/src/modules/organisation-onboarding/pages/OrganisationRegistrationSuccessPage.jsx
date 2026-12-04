import FormActions from '../../../components/forms/FormActions.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import { complimentaryActivationPath, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { parseComplimentaryActivation } from '../../subscriptions/services/subscriptionLifecycle.js'
import OrganisationSummary from '../components/OrganisationSummary.jsx'
import { useOnboardingProgress } from '../hooks/useOnboardingProgress.js'
import { useRegistration } from '../hooks/useOrganisationRegistration.js'

const stepLabels = new Map([
  ['CHOOSE_PLAN', 'Choose a subscription plan'],
  ['COMPLETE_PAYMENT', 'Complete payment'],
  ['ORGANISATION_PROFILE', 'Set up your organisation profile'],
  ['BUSINESS_LOCATIONS', 'Add business locations'],
  ['MODULE_CONFIGURATION', 'Configure modules'],
  ['TEAM_INVITATIONS', 'Invite team members'],
  ['REVIEW_SETUP', 'Review setup'],
  ['COMPLETE', 'Onboarding complete'],
])

export default function OrganisationRegistrationSuccessPage({ preferredPlan }) {
  const { state: { organisation } } = useRegistration()
  const status = useOnboardingProgress(organisation.organisationId)
  const nextStep = status?.progress?.nextStep ?? 'CHOOSE_PLAN'
  const complimentary = parseComplimentaryActivation(status.progress?.activation)
  const activationPending = nextStep === 'CHOOSE_PLAN' || nextStep === 'COMPLETE_PAYMENT'

  return (
    <>
      <h1 tabIndex={-1}>Organisation registered</h1>
      <p className="page-intro">Your organisation is registered and you’ve been assigned as its owner.</p>
      <Card surface="inset" className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 wrap-anywhere text-xl font-bold text-heading">{organisation.name || 'Your organisation'}</h2>
          {activationPending && <Badge tone="accent">Pending Activation</Badge>}
        </div>
        <dl className="mt-4">
          <dt className="text-sm font-semibold text-body">Organisation ID</dt>
          <dd className="mt-1 wrap-anywhere font-mono text-sm text-heading">{organisation.publicId ?? organisation.organisationId}</dd>
          {organisation.tenantId && <>
            <dt className="mt-3 text-sm font-semibold text-body">Tenant ID</dt>
            <dd className="mt-1 wrap-anywhere font-mono text-sm text-heading">{organisation.tenantId}</dd>
          </>}
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-body" role="status">
          {stepLabels.get(nextStep) ?? 'Onboarding in progress'}
        </p>
        {status?.unavailable && (
          <p className="mt-2 text-sm text-body">Showing the progress confirmed during registration.</p>
        )}
      </Card>
      <div className="mt-4"><OrganisationSummary details={organisation} /></div>
      {(activationPending || complimentary) && (
        <FormActions className="justify-end">
          {complimentary ? <Button to={complimentaryActivationPath(organisation.organisationId)}>Review complimentary access</Button> :
            <Button to={withPreferredPlan(registrationPaths.plan, preferredPlan?.code)}>Continue to plans</Button>}
        </FormActions>
      )}
    </>
  )
}
