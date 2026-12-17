import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import { useSubscriptionConfiguration } from '../hooks/useSubscriptionConfiguration.js'
import { buildSubscriptionSummary } from '../services/subscriptionPricingService.js'

export default function ConfiguredSelectionBanner({ preferredPlan }) {
  const { publicCatalogue, publicCatalogueLoading, draft } = useSubscriptionConfiguration()
  if (!publicCatalogue || publicCatalogueLoading || (!draft && !preferredPlan)) return null

  const activeConfig = draft ?? (preferredPlan
    ? { planCode: preferredPlan.code, billingCycle: 'MONTHLY', moduleAddons: [], capacity: {} }
    : null)
  if (!activeConfig || !publicCatalogue.plans.some(plan => plan.code === activeConfig.planCode)) return null

  const summary = buildSubscriptionSummary(publicCatalogue, activeConfig)
  const { plan, TierIcon, cycleMeta, capacities, totalMinor, hasCustomCapacity } = summary

  return (
    <aside
      aria-label="Selected subscription configuration"
      className="mt-4 rounded-control border border-accent/30 bg-panel/55 px-4 py-3 text-sm"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          {TierIcon && (
            <span className="grid size-7 shrink-0 place-items-center rounded-md border border-accent/25 bg-accent/12 text-accent">
              <TierIcon size={15} strokeWidth={1.5} aria-hidden="true" />
            </span>
          )}
          <span className="font-semibold text-heading">
            {plan.name} · {cycleMeta.label}
          </span>
        </div>
        <span className="font-semibold text-heading tabular-nums">
          {formatKes(totalMinor)} <span className="text-xs font-normal text-body">/ {cycleMeta.period}</span>
        </span>
      </div>
      {hasCustomCapacity && (
        <p className="mt-1.5 text-xs text-body tabular-nums">
          Configured capacity:{' '}
          {capacities.map(({ label, total }) => `${total} ${label.toLowerCase()}`).join(' · ')}
        </p>
      )}
    </aside>
  )
}
