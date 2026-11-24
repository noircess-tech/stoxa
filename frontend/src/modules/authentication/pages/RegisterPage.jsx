import { Link, useNavigate } from 'react-router-dom'
import { accountFields } from '../../../../../shared/onboarding/registration.mjs'
import RegistrationForm from '../../../components/ui/RegistrationForm.jsx'
import { legalPaths, publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import PasswordInput from '../components/PasswordInput.jsx'
import { maximumPasswordLength, validateOwnerRegistration } from '../validation/registerSchema.js'

const ownerFields = [
  ...accountFields.filter(field => field.name !== 'password'),
  { name: 'password', label: 'Create password', autoComplete: 'new-password',
    maxLength: maximumPasswordLength * 2, inputComponent: PasswordInput, inputProps: { showStrength: true } },
  { name: 'confirmPassword', label: 'Confirm password', autoComplete: 'new-password',
    maxLength: maximumPasswordLength * 2, inputComponent: PasswordInput },
]

export default function CreateAccount({ preferredPlan }) {
  const { state, createAccount } = useRegistration()
  const navigate = useNavigate()

  async function submit(values) {
    const errors = await createAccount(values)
    if (!Object.keys(errors).length) navigate(withPreferredPlan(registrationPaths.verify, preferredPlan?.code))
    return errors
  }

  return (
    <>
      <h1>Create your account</h1>
      <p className="page-intro">Enter your details to start registering your organisation.</p>
      {preferredPlan && (
        <p className="page-intro">You selected <strong>{preferredPlan.name}</strong>. You can confirm or change your plan after registering your organisation.</p>
      )}
      <RegistrationForm fields={ownerFields} initialValues={state.account ?? {}}
        backTo={preferredPlan ? publicPaths.pricing : publicPaths.home}
        submitLabel="Create Account" validate={validateOwnerRegistration} onSubmit={submit}
        terms={(
          <>
            I agree to the <Link to={legalPaths.terms} target="_blank" rel="noreferrer" className="underline underline-offset-2">Terms and Conditions</Link>{' '}
            and acknowledge the <Link to={legalPaths.privacy} target="_blank" rel="noreferrer" className="underline underline-offset-2">Privacy Policy</Link>.
          </>
        )} />
      <p className="mt-4 text-sm leading-relaxed text-body/90">
        Already have an account?{' '}
        <Link to={publicPaths.signIn} className="underline underline-offset-2">Sign in</Link>
      </p>
    </>
  )
}
