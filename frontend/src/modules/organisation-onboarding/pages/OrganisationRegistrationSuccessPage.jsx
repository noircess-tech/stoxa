import FormActions from '../../../components/forms/FormActions.jsx'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../hooks/useOrganisationRegistration.js'

export default function OrganisationRegistrationSuccessPage({ preferredPlan }) {
  const { state: { organisation } } = useRegistration()

  return (
    <>
      <h1 tabIndex={-1}>Organisation registered</h1>
      <p className="page-intro">Your organisation is registered and you’ve been assigned as its owner.</p>
      <Card surface="inset" className="mt-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <h2 className="min-w-0 wrap-anywhere text-xl font-bold text-heading">{organisation.name}</h2>
          <Badge tone="accent">Pending Activation</Badge>
        </div>
        <dl className="mt-4">
          <dt className="text-sm font-semibold text-body">Organisation ID</dt>
          <dd className="mt-1 wrap-anywhere font-mono text-sm text-heading">{organisation.organisationId}</dd>
        </dl>
        <p className="mt-4 text-sm leading-relaxed text-body">Choose a subscription plan to continue towards activation.</p>
      </Card>
      <FormActions className="justify-end">
        <Button to={withPreferredPlan(registrationPaths.plan, preferredPlan?.code)}>Continue to plans</Button>
      </FormActions>
    </>
  )
}
