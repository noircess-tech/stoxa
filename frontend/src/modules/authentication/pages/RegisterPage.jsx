import { useNavigate } from 'react-router-dom'
import { accountFields } from '../../../../../shared/onboarding/registration.mjs'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { registrationPaths } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'

export default function CreateAccount() {
  const { state, createAccount } = useRegistration()
  const navigate = useNavigate()

  function submit(values) {
    const errors = createAccount(values)
    if (!Object.keys(errors).length) navigate(registrationPaths.verify)
    return errors
  }

  return (
    <>
      <h1>Create your account</h1>
      <p className="page-intro">Enter your details to start registering your organisation.</p>
      <RegistrationForm fields={accountFields} initialValues={state.account ?? {}}
        backTo="/" submitLabel="Continue to verification" terms onSubmit={submit} />
    </>
  )
}
