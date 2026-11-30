import { Link, useLocation } from 'react-router-dom'
import Alert from '../../../components/ui/Alert.jsx'
import { passwordResetPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { isSitePreview, sampleAccount } from '../../onboarding-preview/previewConfig.js'
import LoginForm from '../components/LoginForm.jsx'

export default function LoginPage() {
  const { state: { account }, signIn } = useAuth()
  const { state: navigation } = useLocation()

  return (
    <section className="public-glass mx-auto max-w-xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
      sm:rounded-panel" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title" tabIndex={-1} className="section-heading">Sign in to STOXA</h1>
      {navigation?.sessionExpired && <Alert className="mt-4">Your session expired. Sign in to continue.</Alert>}
      {navigation?.signedOut && <Alert className="mt-4">You’ve been signed out.</Alert>}
      <p className="page-intro">Use the email you registered with as your username.</p>
      {isSitePreview && <Alert className="mt-4">Use {sampleAccount.email} and <code>{sampleAccount.password}</code> for the sample workspace, or use the sample password you just reset.</Alert>}
      <LoginForm email={isSitePreview ? sampleAccount.email : account?.email ?? ''} onSubmit={signIn} />
      <div className="mt-6 flex flex-wrap justify-between gap-x-5 gap-y-2 border-t border-accent/25 pt-4 text-sm text-body">
        <Link to={passwordResetPaths.request} className="text-action">Forgot password?</Link>
        <Link to={registrationPaths.account} className="text-action">Create an account</Link>
      </div>
    </section>
  )
}
