import { useParams } from 'react-router-dom'
import FormActions from '../../../components/forms/FormActions.jsx'
import Alert from '../../../components/ui/Alert.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { organisationDashboardPath, publicPaths } from '../../../constants/routePaths.js'
import { useOnboardingProgress } from '../../organisation-onboarding/hooks/useOnboardingProgress.js'
import { arrangements, hasSubscriptionAccess, parseComplimentaryActivation, validDate } from '../../subscriptions/services/subscriptionLifecycle.js'
import { useWorkspaceData } from '../../workspace/hooks/useWorkspaceData.js'

const dateFormat = new Intl.DateTimeFormat('en-KE', { dateStyle: 'long', timeZone: 'Africa/Nairobi' })

export default function ComplimentaryActivationPage() {
  const { organisationId } = useParams()
  const { progress, checking, unavailable, checkAgain } = useOnboardingProgress(organisationId)
  const legacyGrant = parseComplimentaryActivation(progress?.activation)
  const checkWorkspace = !checking && !unavailable && !legacyGrant && progress?.nextStep === 'COMPLETE'
  const { workspace, status, retry } = useWorkspaceData(checkWorkspace ? organisationId : undefined)
  const subscription = workspace?.subscription
  const grant = legacyGrant ?? (subscription?.arrangement === arrangements.complimentary && subscription.paymentExempt === true
    ? { status: hasSubscriptionAccess(subscription) ? 'ACTIVE' : subscription.status,
      planName: subscription.planName, expiresAt: subscription.complimentary?.expiresAt } : null)
  const loading = checking || checkWorkspace && !status
  const failed = unavailable || checkWorkspace && ['unavailable', 'forbidden', 'sign-in'].includes(status)
  const ready = !failed && !loading && grant?.status === 'ACTIVE' && progress?.nextStep === 'COMPLETE'

  return (
    <>
      <h1 tabIndex={-1}>Complimentary access</h1>
      {loading && <Spinner label="Checking complimentary access" className="mt-4" />}
      {failed && <Alert tone="error" className="mt-4">We couldn’t check your approved access.</Alert>}
      {grant ? (
        <Card surface="inset" className="mt-5 grid gap-3">
          <h2 className="font-bold text-heading">{grant.planName}</h2>
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div><dt>Subscription amount</dt><dd>KES 0.00</dd></div>
            <div><dt>Payment exemption</dt><dd>Approved</dd></div>
            <div><dt>Automatic renewal</dt><dd>Disabled</dd></div>
            {validDate(grant.expiresAt) && <div><dt>Access expires</dt><dd>{dateFormat.format(new Date(grant.expiresAt))}</dd></div>}
          </dl>
          <p role="status">{ready ? 'Your workspace is ready.' : grant.status === 'EXPIRED' ? 'Complimentary access has expired.' :
            grant.status === 'CANCELLED' ? 'Complimentary access has been revoked.' : grant.status === 'FAILED' ?
              'Organisation activation was unsuccessful. Check again or contact support.' : 'Your organisation activation is pending.'}</p>
        </Card>
      ) : !loading && !failed && (
        <Alert className="mt-4">Complimentary access has not been confirmed for this organisation.</Alert>
      )}
      <FormActions>
        {ready ? <Button to={organisationDashboardPath(organisationId)}>Open dashboard</Button> :
          <Button onClick={checkWorkspace ? retry : checkAgain} disabled={loading}>Check again</Button>}
        {!grant && !loading && <Button to={publicPaths.signIn} variant="secondary">Return to sign-in</Button>}
      </FormActions>
    </>
  )
}
