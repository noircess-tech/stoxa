import { Link, useLocation } from 'react-router-dom'
import Alert from '../../../components/ui/Alert.jsx'
import { registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import {
  isSitePreview,
  sampleAccount,
} from '../../onboarding-preview/previewConfig.js'
import LoginForm from '../components/LoginForm.jsx'

export default function LoginPage() {
  const {
    state: { account },
    signIn,
  } = useAuth()

  const { state: navigation } = useLocation()

  return (
    <section
      className="stoxa-original-theme stoxa-nav-glass mx-auto max-w-md p-[clamp(1.25rem,4.5vw,2.5rem)]"
      aria-labelledby="sign-in-title"
    >
      <h1
        id="sign-in-title"
        tabIndex={-1}
        className="section-heading focus:outline-none"
      >
        Sign in to STOXA
      </h1>

      {navigation?.sessionExpired && (
        <Alert className="mt-4">
          Your session expired. Sign in to continue.
        </Alert>
      )}

      {navigation?.signedOut && (
        <Alert className="mt-4">
          You've been signed out.
        </Alert>
      )}

      <p className="page-intro">
        Enter your username or registered email.
      </p>

      {isSitePreview && (
        <Alert className="mt-4">
          Use <code>{sampleAccount.username}</code> and{' '}
          <code>{sampleAccount.password}</code> to open
          the sample workspace.
        </Alert>
      )}

      <LoginForm
        username={
          isSitePreview
            ? sampleAccount.username
            : account?.username || account?.email || ''
        }
        onSubmit={signIn}
      />

      <div className="mt-6 grid gap-2 border-t border-accent/25 pt-4 text-center text-sm text-body">
        <Link
          to={registrationPaths.account}
          className="text-action"
        >
          Create an account
        </Link>
      </div>
    </section>
  )
}