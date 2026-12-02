import SegmentedBillingSelector from '../../subscriptions/components/SegmentedBillingSelector.jsx'
import { billingCycles } from '../../subscriptions/utils/pricingFormatter.js'

export default function BillingToggle({ annual, onChange, label = 'Billing cycle', className = '' }) {
  return (
    <SegmentedBillingSelector
      value={annual ? billingCycles.annual : billingCycles.monthly}
      onChange={cycle => onChange(cycle === billingCycles.annual)}
      label={label}
      className={className}
    />
  )
}
