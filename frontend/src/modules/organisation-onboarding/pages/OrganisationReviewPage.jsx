import { useNavigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import FormActions from '../../../components/forms/FormActions.jsx'
import Button from '../../../components/ui/Button.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import OrganisationSummary from '../components/OrganisationSummary.jsx'
import SaveProgressIndicator from '../components/SaveProgressIndicator.jsx'
import { useRegistration } from '../hooks/useOrganisationRegistration.js'

export default function OrganisationReviewPage({ preferredPlan }) {
  const { state, submitOrganisation } = useRegistration()
  const navigate = useNavigate()
  const { organisationDraft, submittingOrganisation, organisationError } = state

  return (
    <>
      <h1 tabIndex={-1}>Review organisation details</h1>
      <p className="page-intro">Check your organisation details before submitting them.</p>
      <form className="registration-form" aria-busy={submittingOrganisation} onSubmit={event => {
        event.preventDefault()
        void submitOrganisation()
      }}>
        <OrganisationSummary details={organisationDraft} />
        <SaveProgressIndicator saving={submittingOrganisation} />
        <ErrorMessage className="mt-4">{organisationError}</ErrorMessage>
        <FormActions>
          <Button variant="secondary" disabled={submittingOrganisation}
            onClick={() => navigate(withPreferredPlan(registrationPaths.organisation, preferredPlan?.code))}>
            Edit details
          </Button>
          <Button type="submit" disabled={submittingOrganisation}>
            {submittingOrganisation ? 'Registering…' : 'Register Organisation'}
          </Button>
        </FormActions>
      </form>
    </>
  )
}
