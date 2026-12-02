import { formatKes } from '../../../../../../shared/onboarding/plans.mjs'
import ConfiguredPlanDetails from '../../../subscriptions/components/ConfiguredPlanDetails.jsx'
import { SubscriptionDetails } from '../../../subscriptions/pages/SubscriptionDetailsPage.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'

export default function WorkspaceSubscriptionPage() {
  const { workspace, retry, demo } = useWorkspace()
  if (demo) return (
    <div className="space-y-6">
      <PageHeader title="Subscription" description="Explore the modules and capacity in the selected plan." />
      <section className="workspace-frame max-w-2xl space-y-4 rounded-panel p-5 sm:p-7">
        <h2 className="text-xl font-semibold text-heading">{demo.plan.name}</h2>
        <p className="text-sm">{formatKes(demo.plan.monthlyPriceMinor)} per month · {formatKes(demo.plan.annualPriceMinor)} per year</p>
        <ConfiguredPlanDetails catalogue={demo.catalogue} plan={demo.plan} />
      </section>
    </div>
  )
  return <SubscriptionDetails organisationId={workspace.organisation.id} workspace={workspace}
    status="ready" retry={retry} />
}
