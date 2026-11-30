import { useParams } from 'react-router-dom'
import FormActions from '../../../components/forms/FormActions.jsx'
import Alert from '../../../components/ui/Alert.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { organisationDashboardPath, publicPaths } from '../../../constants/routePaths.js'
import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import { parseComplimentaryActivation, validDate } from '../../subscriptions/services/subscriptionLifecycle.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })

export default function ComplimentaryActivationPage() {
  const { organisationId } = useParams()
  const { progress, checking, unavailable, checkAgain } = useOnboardingProgress(organisationId)
  const grant = parseComplimentaryActivation(progress?.activation)
  const ready = !unavailable && !checking && grant?.status === 'ACTIVE' && progress?.nextStep === 'COMPLETE'

  return (
    <>
      <h1 tabIndex={-1}>Complimentary access</h1>
      {checking && <Spinner label="Checking complimentary access" className="mt-4" />}
      {unavailable && <Alert tone="error" className="mt-4">We couldn’t check your approved access.</Alert>}
      {grant ? (
        <Card surface="inset" className="mt-5 grid gap-3">
          <h2 className="font-bold text-heading">{grant.planName}</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt>Subscription amount</dt><dd>KES 0.00</dd></div>
            <div><dt>Payment exemption</dt><dd>Approved</dd></div>
            <div><dt>Automatic renewal</dt><dd>Disabled</dd></div>
            {validDate(grant.expiresAt) && <div><dt>Access expires</dt><dd>{dateFormat.format(new Date(grant.expiresAt))}</dd></div>}
          </dl>
          <p role="status">{ready ? 'Your workspace is ready.' : grant.status === 'FAILED' ?
            'Organisation activation was unsuccessful. Check again or contact support.' : 'Your organisation activation is pending.'}</p>
        </Card>
      ) : !checking && !unavailable && (
        <Alert className="mt-4">Complimentary access has not been confirmed for this organisation.</Alert>
      )}
      <FormActions>
        {ready ? <Button to={organisationDashboardPath(organisationId)}>Open dashboard</Button> :
          <Button onClick={checkAgain} disabled={checking}>Check again</Button>}
        {!grant && !checking && <Button to={publicPaths.signIn} variant="secondary">Return to sign-in</Button>}
      </FormActions>
    </>
  )
}
