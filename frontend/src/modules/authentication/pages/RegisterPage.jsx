import { Link } from 'react-router-dom'
import { publicPaths } from '../../../constants/routePaths.js'
import { isOnboardingPreview, previewBase } from '../../onboarding-preview/previewConfig.js'
import RegisterForm from '../components/RegisterForm.jsx'
import { useRegister } from '../hooks/useRegister.js'

export default function CreateAccount({ preferredPlan }) {
  const registration = useRegister(preferredPlan)

  return (
    <>
      <h1 tabIndex={-1}>Create your account</h1>
      <p className="page-intro">Enter your details to start registering your organisation.</p>
      {preferredPlan && (
        <p className="page-intro">You selected <strong>{preferredPlan.name}</strong>. You can confirm or change your plan after registering your organisation.</p>
      )}
      <RegisterForm {...registration} />
      {!isOnboardingPreview && (
        <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm leading-relaxed text-body/90">
          <p>
            Already have an account?{' '}
            <Link to={publicPaths.signIn} className="underline underline-offset-2">Sign in</Link>
          </p>
          {import.meta.env.DEV && <a href={previewBase} className="text-action">Preview onboarding locally</a>}
        </div>
      )}
    </>
  )
}
