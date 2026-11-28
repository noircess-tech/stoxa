import { Link } from 'react-router-dom'
import SuccessMessage from '../../../components/feedback/SuccessMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import { organisationDashboardPath, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import LoginForm from '../components/LoginForm.jsx'

export default function LoginPage() {
  const { state: { account, signInSession }, signIn } = useAuth()

  return (
    <section className="public-glass mx-auto max-w-xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
      sm:rounded-panel" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title" tabIndex={-1} className="section-heading">Sign in to STOXA</h1>
      {signInSession ? (
        <div className="mt-5 space-y-5">
          <SuccessMessage>Signed in as {account.email}.</SuccessMessage>
          {signInSession.workspaceReady && signInSession.organisationId && (
            <Button to={organisationDashboardPath(signInSession.organisationId)}>Open dashboard</Button>
          )}
          {signInSession.canRegisterOrganisation && (
            <Button to={registrationPaths.organisation}>Register your organisation</Button>
          )}
        </div>
      ) : (
        <>
          <p className="page-intro">Use the email address and password for your STOXA account.</p>
          <LoginForm email={account?.email ?? ''} onSubmit={signIn} />
          <div className="mt-6 flex flex-wrap justify-between gap-x-5 gap-y-2 border-t border-accent/25 pt-4 text-sm text-body">
            <Link to={publicPaths.contact} className="text-action">Need help signing in?</Link>
            <Link to={registrationPaths.account} className="text-action">Create an account</Link>
          </div>
        </>
      )}
    </section>
  )
}
