import { LazyMotion, domAnimation, m, useReducedMotion } from 'framer-motion'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import Badge from '../../../components/ui/Badge.jsx'
import Button from '../../../components/ui/Button.jsx'
import Card from '../../../components/ui/Card.jsx'
import Spinner from '../../../components/ui/Spinner.jsx'
import { publicPaths } from '../../../constants/routePaths.js'
import ModuleIcon from '../../landing/components/ModuleIcon.jsx'
import { modules } from '../../landing/data/modules.js'
import { isOnboardingPreview, previewBase } from '../../onboarding-preview/previewConfig.js'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'
import { getOrganisationWorkspace, subscriptionStatusLabels } from '../services/workspaceApi.js'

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
  const subscriptionActive = subscription.status === 'ACTIVE'
  const moduleEntitlements = new Set(subscription.moduleCodes)
  const availableModules = subscriptionActive
    ? modules.filter(module => moduleEntitlements.has(module.name.toUpperCase().replaceAll(' ', '_')))
    : []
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
              <Badge tone={subscriptionActive ? 'accent' : 'neutral'}>{subscriptionStatusLabels[subscription.status]}</Badge>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <div className="col-span-2">
                <dt>Plan</dt>
                <dd className="mt-1 text-xl font-bold text-heading">{subscription.planName}</dd>
              </div>
              <div>
                <dt>Billing cycle</dt>
                <dd className="mt-1 font-semibold text-heading">{subscription.billingCycle === billingCycles.annual ? 'Annual' : 'Monthly'}</dd>
              </div>
              <div>
                <dt>Included users</dt>
                <dd className="mt-1 font-semibold text-heading">{subscription.includedUsers}</dd>
              </div>
            </dl>
          </Card>
        </div>
        <section id="available-modules" aria-labelledby="workspace-modules-heading" className="mt-8 scroll-mt-5">
          <h2 id="workspace-modules-heading" className="text-xl font-bold tracking-tight text-heading">Available modules</h2>
          {availableModules.length ? (
            <ul className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {availableModules.map(({ name, icon, description }) => (
                <Card as="li" key={name} surface="inset" className="flex items-start gap-3 sm:p-4">
                  <ModuleIcon icon={icon} />
                  <div className="min-w-0">
                    <h3 className="font-bold text-heading">{name}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-body">{description}</p>
                  </div>
                </Card>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-body">
              {subscriptionActive ? 'No module access has been assigned to this workspace.' : 'Module access is available with an active subscription.'}
            </p>
          )}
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
  const [result, setResult] = useState(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()

    getOrganisationWorkspace(organisationId, controller.signal).then(
      workspace => {
        if (controller.signal.aborted) return
        setResult({ organisationId, attempt, workspace, status: workspace ? 'ready' : 'activation-required' })
      },
      error => {
        if (controller.signal.aborted) return
        const status = error.status === 401 ? 'sign-in' : error.status === 403 ? 'forbidden' : 'unavailable'
        setResult({ organisationId, attempt, status })
      },
    )

    return () => controller.abort()
  }, [organisationId, attempt])

  const current = result?.organisationId === organisationId && result?.attempt === attempt ? result : null
  return current?.workspace
    ? <DashboardOverview {...current.workspace} />
    : <WorkspaceState status={current?.status} retry={() => setAttempt(value => value + 1)} />
}
