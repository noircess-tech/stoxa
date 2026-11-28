import { Link } from 'react-router-dom'
import { passwordResetPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import LoginForm from '../components/LoginForm.jsx'

export default function LoginPage() {
  const { state: { account }, signIn } = useAuth()

  return (
    <section className="public-glass mx-auto max-w-xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
      sm:rounded-panel" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title" tabIndex={-1} className="section-heading">Sign in to STOXA</h1>
      <p className="page-intro">Use the email you registered with as your username.</p>
      <LoginForm email={account?.email ?? ''} onSubmit={signIn} />
      <div className="mt-6 flex flex-wrap justify-between gap-x-5 gap-y-2 border-t border-accent/25 pt-4 text-sm text-body">
        <Link to={passwordResetPaths.request} className="text-action">Forgot password?</Link>
        <Link to={registrationPaths.account} className="text-action">Create an account</Link>
      </div>
    </section>
  )
}
