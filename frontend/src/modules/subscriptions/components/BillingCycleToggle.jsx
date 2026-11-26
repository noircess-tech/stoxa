import { useId } from 'react'
import Badge from '../../../components/ui/Badge.jsx'
import RadioGroup from '../../../components/ui/RadioGroup.jsx'
import { billingCycles } from '../utils/pricingFormatter.js'

export default function BillingCycleToggle({ value, onChange, annualDiscountBps }) {
  const name = useId()
  const options = [
    { value: billingCycles.monthly, label: <span className="font-semibold text-heading">Monthly</span> },
    {
      value: billingCycles.annual,
      label: (
        <span className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold text-heading">Annual</span>
          {annualDiscountBps > 0 && <Badge tone="accent">Save {annualDiscountBps / 100}%</Badge>}
        </span>
      ),
    },
  ]
  return <RadioGroup name={name} legend="Billing frequency" options={options} value={value} onChange={onChange} required />
}
