import { formatKes } from '../../../../../shared/onboarding/plans.mjs'
import PlanFeaturesList from './PlanFeaturesList.jsx'
import UserSeatIndicator from './UserSeatIndicator.jsx'

export default function SubscriptionPlanCard({ plan, selected, onSelect }) {
  return (
    <label className="plan-card" data-selected={selected}>
      <span className="plan-name">
        <span>{plan.name}</span>
        <input type="radio" name="plan" value={plan.code} checked={selected}
          aria-label={plan.name} onChange={() => onSelect(plan.code)} />
      </span>
      <span className="plan-price block">{formatKes(plan.monthlyPriceMinor)}</span>
      <span className="plan-period block">per month / organisation</span>
      <span className="plan-included block"><UserSeatIndicator users={plan.includedUsers} moduleCount={plan.modules.length} /></span>
      <PlanFeaturesList modules={plan.modules} />
    </label>
  )
}
