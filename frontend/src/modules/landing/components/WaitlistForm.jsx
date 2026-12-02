import { Link } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import { legalPaths } from '../../../constants/routePaths.js'
import { usePublicSubmission } from '../hooks/usePublicSubmission.js'

export default function WaitlistForm() {
  const { submit, submitting, status } = usePublicSubmission('waitlist')

  function joinWaitlist(event) {
    event.preventDefault()
    const form = event.currentTarget
    const email = new FormData(form).get('email').trim()
    return submit(form, { email })
  }

  return (
    <form className="max-w-xl" aria-label="Launch waitlist" onSubmit={joinWaitlist}>
      <fieldset className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end" disabled={submitting}>
        <label className="grid min-w-0 flex-1 gap-1.5 text-sm font-semibold text-heading">
          Email address for launch updates
          <input className="min-h-12 w-full rounded-control border border-accent/65 bg-surface px-3 text-sm font-normal text-heading"
            name="email" type="email" autoComplete="email" maxLength={254} required />
        </label>
        <Button className="shrink-0 disabled:cursor-wait" type="submit" disabled={submitting}>
          {submitting ? 'Joining…' : 'Join the Waitlist'}
        </Button>
      </fieldset>
      <Link className="mt-2 inline-block text-sm text-body/90 underline underline-offset-2"
        to={legalPaths.privacy} target="_blank" rel="noreferrer">Privacy Policy</Link>
      {status?.received && <p role="status" className="mt-3 text-sm text-heading">You’re on the STOXA launch waitlist.</p>}
      {status?.error && <p role="alert" className="mt-3 text-sm text-heading">{status.error}</p>}
    </form>
  )
}
