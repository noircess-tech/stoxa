import { useNavigate } from 'react-router-dom'
import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { isOnboardingPreview, sampleOrganisation } from '../../onboarding-preview/previewConfig.js'
import { useRegistration } from '../hooks/useOrganisationRegistration.js'

export default function OrganisationRegistrationPage({ preferredPlan }) {
  const { state, saveOrganisationDraft } = useRegistration()
  const navigate = useNavigate()

  function submit(values) {
    const errors = saveOrganisationDraft(values)
    if (!Object.keys(errors).length) navigate(withPreferredPlan(registrationPaths.organisationReview, preferredPlan?.code))
    return errors
  }

  return (
    <>
      <h1 tabIndex={-1}>Register your organisation</h1>
      <p className="page-intro">Enter the details for the business you’ll manage as Organisation Owner.</p>
      <RegistrationForm fields={organisationFields} initialValues={state.organisationDraft ?? (isOnboardingPreview ? sampleOrganisation : {})}
        backTo={withPreferredPlan(registrationPaths.verify, preferredPlan?.code)} submitLabel="Review details" onSubmit={submit} />
    </>
  )
}
