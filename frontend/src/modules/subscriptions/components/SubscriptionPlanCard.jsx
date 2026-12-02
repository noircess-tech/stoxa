import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import PlanFeaturesList from './PlanFeaturesList.jsx'
import UserSeatIndicator from './UserSeatIndicator.jsx'

export default function SubscriptionPlanCard({ plan, selected, onSelect, taxMode, unavailable = false }) {
  return (
    <label className="plan-card" data-selected={selected}>
      <span className="plan-name">
        <span>{plan.name}</span>
        <input type="radio" name="plan" value={plan.code} checked={selected}
          aria-label={plan.name} disabled={unavailable} onChange={() => onSelect(plan.code)} />
      </span>
      <span className="plan-price block">{formatKes(plan.monthlyPriceMinor)}</span>
      <span className="plan-period block">per month / organisation</span>
      {taxMode && <span className="plan-period block">{taxMode === 'INCLUSIVE' ? 'Tax included' : 'Before tax'}</span>}
      <span className="plan-included block"><UserSeatIndicator users={plan.includedUsers} moduleCount={plan.modules.length} /></span>
      <PlanFeaturesList modules={plan.modules} />
      {unavailable && <span className="mt-2 block text-sm">Currently unavailable for checkout</span>}
    </label>
  )
}
