import { Link } from 'react-router-dom'
import { registrationPaths } from '../../../constants/routePaths.js'

export default function LoginPage() {
  return (
    <section className="public-glass mx-auto max-w-2xl rounded-card p-[clamp(1.125rem,4.5vw,3.25rem)]
      sm:rounded-panel" aria-labelledby="sign-in-title">
      <h1 id="sign-in-title" tabIndex={-1} className="section-heading">Sign in to STOXA</h1>
      <p className="mt-3 leading-relaxed text-body/90">
        Account sign-in is currently unavailable.
      </p>
      <Link className="public-action public-action-primary mt-6" to={registrationPaths.account}>
        Create an account
      </Link>
    </section>
  )
}
