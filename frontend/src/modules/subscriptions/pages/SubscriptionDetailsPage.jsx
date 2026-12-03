import { Navigate } from 'react-router-dom'
import ErrorMessage from '../../../components/feedback/ErrorMessage.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { accountPaths, publicPaths, registrationPaths } from '../../../constants/routePaths.js'
import { useAuth } from '../../../context/AuthContext.jsx'
import { useRegistration } from '../../organisation-onboarding/hooks/useOrganisationRegistration.js'
import BillingDetails from '../components/BillingDetails.jsx'
import ModuleEntitlements from '../components/ModuleEntitlements.jsx'
import RenewalDateCard from '../components/RenewalDateCard.jsx'
import SubscriptionStatus from '../components/SubscriptionStatus.jsx'
import UserSeatIndicator from '../components/UserSeatIndicator.jsx'
import { useWorkspaceData } from '../../workspace/hooks/useWorkspaceData.js'
import { arrangements, hasSubscriptionAccess } from '../services/subscriptionLifecycle.js'
import { billingCycles } from '../utils/pricingFormatter.js'

export default function SubscriptionDetailsPage() {
  const { state: { organisation } } = useRegistration()
  const organisationId = organisation?.organisationId
  const result = useWorkspaceData(organisationId)
  return <SubscriptionDetails organisationId={organisationId} {...result} />
}

export function SubscriptionDetails({ organisationId, workspace, status, retry }) {
  const { state: { csrfToken } } = useAuth()
  const subscription = workspace?.subscription
  const active = hasSubscriptionAccess(subscription)
  const capacity = [['Branches', subscription?.capacity?.branches], ['Registers', subscription?.capacity?.registers],
    ['Warehouses', subscription?.capacity?.warehouses]].filter(([, limit]) => Number.isSafeInteger(limit) && limit >= 0)

  if (!csrfToken) return <Navigate to={publicPaths.signIn} replace state={{ returnTo: { pathname: accountPaths.subscription } }} />

  return (
    <section aria-labelledby="account-subscription-title">
      <h1 id="account-subscription-title" className="text-3xl font-bold tracking-tight text-heading">Your subscription</h1>
      {!organisationId ? (
        <div className="mt-4"><Button to={registrationPaths.organisation}>Register your organisation</Button></div>
      ) : !status && <Spinner className="mt-4" label="Loading subscription" />}
      {status === 'sign-in' && <Button className="mt-4" to={publicPaths.signIn}>Sign in</Button>}
      {status === 'forbidden' && <ErrorMessage className="mt-4">You need access to this organisation to view its subscription.</ErrorMessage>}
      {status === 'activation-required' && <p className="mt-4 text-sm text-body">Subscription details appear when your workspace is ready.</p>}
      {status === 'unavailable' && (
        <div className="mt-4 space-y-3"><ErrorMessage>We couldn’t load the subscription.</ErrorMessage>
          <Button variant="secondary" onClick={retry}>Try again</Button></div>
      )}
      {subscription && (
        <>
          <div className="mt-6 grid items-start gap-4 md:grid-cols-2">
            <Card as="section" surface="raised">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-xl font-bold text-heading">{subscription.planName}</h2>
                <SubscriptionStatus status={subscription.status} />
              </div>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div><dt>Billing cycle</dt><dd className="font-semibold text-heading">
                  {subscription.arrangement === arrangements.complimentary ? 'Complimentary' : subscription.billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'}</dd></div>
                <div><dt>Included seats</dt><dd className="font-semibold text-heading"><UserSeatIndicator users={subscription.includedUsers} /></dd></div>
                {active && capacity.map(([label, limit]) => (
                  <div key={label}><dt>{label}</dt><dd className="font-semibold text-heading">{limit}</dd></div>
                ))}
              </dl>
            </Card>
            <RenewalDateCard renewsAt={subscription.renewsAt} />
          </div>
          <BillingDetails subscription={subscription} csrfToken={csrfToken} organisationId={organisationId} refresh={retry} />
          <section className="mt-8" aria-labelledby="account-module-access">
            <h2 id="account-module-access" className="text-xl font-bold text-heading">Included modules</h2>
            <ModuleEntitlements active={active} moduleCodes={subscription.moduleCodes} />
          </section>
        </>
      )}
    </section>
  )
}
