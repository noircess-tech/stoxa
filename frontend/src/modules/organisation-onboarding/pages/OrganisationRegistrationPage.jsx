import { useNavigate } from 'react-router-dom'
import { organisationFields } from '../../../../../shared/onboarding/registration.mjs'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../hooks/useOrganisationRegistration.js'

export default function OrganisationDetails({ preferredPlan }) {
  const { state, register } = useRegistration()
  const navigate = useNavigate()

  function submit(values) {
    const errors = register(values)
    if (!Object.keys(errors).length) navigate(withPreferredPlan(registrationPaths.plan, preferredPlan?.code))
    return errors
  }

  return (
    <>
      <h1>Register your organisation</h1>
      <p className="page-intro">Enter the details for the business you’ll manage as Organisation Owner.</p>
      <RegistrationForm fields={organisationFields} initialValues={state.organisation ?? {}}
        backTo={withPreferredPlan(registrationPaths.verify, preferredPlan?.code)} submitLabel="Continue to plans" onSubmit={submit} />
    </>
  )
}
