import { hasSubscriptionAccess } from '../../subscriptions/services/subscriptionLifecycle.js'
import ModuleEntitlements from '../../subscriptions/components/ModuleEntitlements.jsx'

export default function EntitlementsSummary({ subscription }) {
  if (!hasSubscriptionAccess(subscription)) return null

  return (
    <section aria-labelledby="activation-modules" className="mt-6">
      <h2 id="activation-modules" className="text-lg font-bold text-heading">Included modules</h2>
      <ModuleEntitlements moduleCodes={subscription.moduleCodes} active />
    </section>
  )
}
