import { annualDiscountPercent } from '../../../../../shared/onboarding/plans.mjs'

export default function BillingToggle({ annual, onChange }) {
  return (
    <div className="public-inset inline-flex max-w-full flex-wrap gap-1 rounded-control p-1" role="group" aria-label="Billing cycle">
      <button
        type="button"
        aria-pressed={!annual}
        className="min-h-11 cursor-pointer rounded-control px-3 text-sm font-bold text-heading
          aria-pressed:bg-accent aria-pressed:text-on-accent sm:px-4"
        onClick={() => onChange(false)}
      >
        Monthly
      </button>
      <button
        type="button"
        aria-pressed={annual}
        className="min-h-11 cursor-pointer rounded-control px-3 text-sm font-bold text-heading
          aria-pressed:bg-accent aria-pressed:text-on-accent sm:px-4"
        onClick={() => onChange(true)}
      >
        Annual · Save {annualDiscountPercent}%
      </button>
    </div>
  )
}
