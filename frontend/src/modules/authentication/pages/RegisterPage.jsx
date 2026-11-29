import { useState } from 'react'
import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { publicPaths, registrationPaths, withPreferredPlan } from '../../../constants/routePaths.js'
import { isOnboardingPreview, previewBase } from '../../onboarding-preview/previewConfig.js'
import AccountDetailsPanel from '../components/AccountDetailsPanel.jsx'
import RegisterForm from '../components/RegisterForm.jsx'
import { useRegister } from '../hooks/useRegister.js'

export default function CreateAccount({ preferredPlan }) {
  const registration = useRegister(preferredPlan)
  const { state: { account, challenge, emailVerified } } = useAuth()

  const [editingEmail, setEditingEmail] = useState(false)

  if (account && (emailVerified || (challenge && !editingEmail))) {
    return (
      <>
        <h1 tabIndex={-1}>Account details</h1>
        <p className="page-intro">{emailVerified ? 'Your account is created and your email is verified.' : 'Your account is awaiting email verification.'}</p>
        <AccountDetailsPanel onUseDifferentEmail={() => setEditingEmail(true)} />
        <div className="registration-actions justify-end">
          <Button to={withPreferredPlan(registrationPaths.verify, preferredPlan?.code)}>
            {emailVerified ? 'Review email verification' : 'Continue to verification'}
          </Button>
        </div>
      </>
    )
  }

  return (
    <>
      <h1 tabIndex={-1}>Create your account</h1>
      <p className="page-intro">Enter your details to start registering your organisation.</p>
      {preferredPlan && (
        <p className="page-intro">You selected <strong>{preferredPlan.name}</strong>. You can confirm or change your plan after registering your organisation.</p>
      )}
      <RegisterForm {...registration} />
      {editingEmail && <div className="mt-4">
        <Button variant="text" onClick={() => setEditingEmail(false)}>Continue with the original email</Button>
      </div>}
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
