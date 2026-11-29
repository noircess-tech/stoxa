import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useParams } from 'react-router-dom'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { accountPaths, publicPaths } from '../../../constants/routePaths.js'
import { isOnboardingPreview, previewBase } from '../../onboarding-preview/previewConfig.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import { arrangements, hasSubscriptionAccess } from '../../subscriptions/services/subscriptionLifecycle.js'
import ModuleEntitlements from '../../subscriptions/components/ModuleEntitlements.jsx'
import SubscriptionStatus from '../../subscriptions/components/SubscriptionStatus.jsx'
import { useSubscriptionDetails } from '../../subscriptions/hooks/useSubscriptionDetails.js'

const navigation = [
  { id: 'overview', label: 'Overview' },
  { id: 'subscription', label: 'Subscription' },
  { id: 'available-modules', label: 'Available modules' },
]

const accessMessages = {
  'sign-in': { title: 'Sign in to open your workspace', description: 'Use the account linked to this organisation.' },
  forbidden: { title: 'Workspace access denied', description: 'Your account needs access to this organisation.' },
  'activation-required': { title: 'Workspace activation pending', description: 'Your dashboard opens once the organisation is activated.' },
  unavailable: { title: 'Workspace details unavailable', description: 'Try loading the dashboard again.' },
}

function WorkspaceState({ status, retry }) {
  const copy = accessMessages[status]
  return (
    <Card surface="inset" className="max-w-2xl">
      <h1 className="text-2xl font-bold tracking-tight text-heading">{copy?.title ?? 'Loading your workspace'}</h1>
      {copy && <p className="mt-2 text-sm leading-relaxed text-body">{copy.description}</p>}
      {!copy && <Spinner className="mt-4" label="Loading workspace details" />}
      {status === 'sign-in' && <Button to={publicPaths.signIn} className="mt-5">Sign in</Button>}
      {status === 'unavailable' && <Button onClick={retry} className="mt-5">Try again</Button>}
    </Card>
  )
}

function DashboardOverview({ organisation, subscription }) {
  const reducedMotion = useReducedMotion()
  const details = [
    ['Organisation ID', organisation.id],
    ['Organisation type', organisation.type],
    ['Industry', organisation.industry],
    ['Country', organisation.countryCode],
    ['Business email', organisation.businessEmail],
    ['Business phone', organisation.businessPhone],
  ].filter(([, value]) => typeof value === 'string' && value.trim())

  return (
    <div className="grid gap-6 lg:grid-cols-[12rem_minmax(0,1fr)] lg:gap-8">
      <nav aria-label="Organisation dashboard" className="self-start rounded-card border border-accent/20 bg-surface p-2">
        <ul className="flex flex-wrap gap-1 lg:flex-col">
          {navigation.map(({ id, label }) => (
            <li key={id}>
              <a href={`#${id}`} className="block rounded-control px-3 py-2.5 text-sm font-semibold text-heading hover:bg-panel">
                {label}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <div className="min-w-0">
        <LazyMotion features={domAnimation}>
          <m.header id="overview" className="scroll-mt-5"
            initial={reducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }} transition={{ duration: reducedMotion ? 0 : 0.25 }}>
            <h1 className="wrap-anywhere text-3xl font-bold tracking-tight text-heading sm:text-4xl">{organisation.name}</h1>
            <p className="mt-2 text-sm text-body">Organisation dashboard</p>
          </m.header>
        </LazyMotion>
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <Card as="section" surface="raised" aria-labelledby="org-details-heading">
            <h2 id="org-details-heading" className="font-bold text-heading">Organisation details</h2>
            <dl className="mt-4 grid gap-3 text-sm">
              {details.map(([label, value]) => (
                <div key={label} className="grid gap-y-0.5 sm:grid-cols-[minmax(7.5rem,auto)_minmax(0,1fr)] sm:gap-x-3">
                  <dt>{label}</dt>
                  <dd className="wrap-anywhere font-semibold text-heading">{value}</dd>
                </div>
              ))}
            </dl>
          </Card>
          <Card id="subscription" as="section" surface="raised" aria-labelledby="workspace-plan-heading" className="scroll-mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 id="workspace-plan-heading" className="font-bold text-heading">Subscription</h2>
              <SubscriptionStatus status={subscription.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2">
                <dt>Plan</dt>
                <dd className="mt-1 text-xl font-bold text-heading">{subscription.planName}</dd>
              </div>
              <div>
                <dt>Billing cycle</dt>
                <dd className="mt-1 font-semibold text-heading">{subscription.arrangement === arrangements.complimentary ? 'Complimentary' : subscription.billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'}</dd>
              </div>
              <div>
                <dt>Included users</dt>
                <dd className="mt-1 font-semibold text-heading">{subscription.includedUsers}</dd>
              </div>
            </dl>
            <Button variant="text" className="mt-4" to={accountPaths.subscription}>View subscription</Button>
          </Card>
        </div>
        <section id="available-modules" aria-labelledby="workspace-modules-heading" className="mt-8 scroll-mt-5">
          <h2 id="workspace-modules-heading" className="text-xl font-bold tracking-tight text-heading">Available modules</h2>
          <ModuleEntitlements moduleCodes={subscription.moduleCodes} active={hasSubscriptionAccess(subscription)} />
        </section>
        {import.meta.env.DEV && isOnboardingPreview && (
          <a href={previewBase} className="text-action mt-7 inline-block text-sm">Restart local preview</a>
        )}
      </div>
    </div>
  )
}

export default function OrganisationDashboard() {
  const { organisationId } = useParams()
  const { workspace, status, retry } = useSubscriptionDetails(organisationId)
  return workspace ? <DashboardOverview {...workspace} /> : <WorkspaceState status={status} retry={retry} />
}
