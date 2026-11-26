import { useId } from 'react'
import { annualDiscountPercent } from '../../../../../shared/onboarding/plans.mjs'
import Badge from '../../../components/ui/Badge.jsx'
import RadioGroup from '../../../components/ui/RadioGroup.jsx'
import { billingCycles } from '../utils/pricingFormatter.js'

const options = [
  { value: billingCycles.monthly, label: <span className="font-semibold text-heading">Monthly</span> },
  {
    value: billingCycles.annual,
    label: (
      <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-heading">Annual</span>
        <Badge tone="accent">Save {annualDiscountPercent}%</Badge>
      </span>
    ),
  },
]

export default function BillingCycleToggle({ value, onChange }) {
  const name = useId()
  return <RadioGroup name={name} legend="Billing frequency" options={options} value={value} onChange={onChange} required />
}
