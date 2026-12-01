import { useId } from 'react'

export default function ConfigurationBillingCycle({ value, onChange, label = 'Billing cycle' }) {
  const name = useId()
  return (
    <fieldset className="public-inset inline-flex max-w-full flex-wrap gap-1 rounded-control p-1.5">
      <legend className="sr-only">{label}</legend>
      {[['MONTHLY', 'Monthly'], ['ANNUAL', 'Annually']].map(([cycle, text]) => (
        <label key={cycle} className="cursor-pointer">
          <input className="peer sr-only" type="radio" name={name} value={cycle} checked={value === cycle}
            onChange={() => onChange(cycle)} />
          <span className="flex min-h-10 items-center rounded-lg px-4 text-sm font-semibold peer-checked:bg-panel peer-checked:text-heading peer-focus-visible:outline-2 peer-focus-visible:outline-accent">
            {text}
          </span>
        </label>
      ))}
    </fieldset>
  )
}
