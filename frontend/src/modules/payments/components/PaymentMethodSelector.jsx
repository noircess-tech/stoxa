import { paymentMethodLabels, paymentMethods } from '../services/paymentApi.js'
import PaymentMethodIcon from './PaymentMethodIcon.jsx'

const options = [
  { method: paymentMethods.mpesa, description: 'Approve payment on your Safaricom phone.' },
  { method: paymentMethods.till, description: 'Pay from a business Till account.' },
  { method: paymentMethods.pesalink, description: 'Transfer from your mobile or internet banking app.' },
  { method: paymentMethods.card, description: 'Pay in the secure Paystack popup.' },
]

export default function PaymentMethodSelector({ value, onChange, disabled, methods }) {
  return (
    <fieldset disabled={disabled} className="grid min-w-0 gap-2.5">
      <legend className="mb-2 text-sm font-bold text-heading">Payment method</legend>
      {options.map(({ method, description }) => {
        const option = methods?.find(option => option.method === method)
        const label = paymentMethodLabels[method]
        const hintId = `payment-method-${method.toLowerCase()}-hint`
        const unavailableReason = typeof option?.reason === 'string' && option.reason.trim()
          ? option.reason : 'Unavailable for this payment.'

        return (
          <label key={method} className="public-inset flex min-h-16 items-center gap-3 rounded-control px-3 py-2.5
            has-checked:border-accent has-checked:bg-panel/65 has-disabled:opacity-70">
            <input type="radio" name="payment-method" aria-label={label} aria-describedby={hintId}
              value={method} checked={value === method} disabled={!option?.available} required
              onChange={() => onChange(method)} />
            <PaymentMethodIcon method={method} />
            <span className="min-w-0">
              <span className="block text-sm font-bold text-heading">{label}</span>
              <span id={hintId} className="mt-0.5 block text-xs leading-relaxed text-body">
                {methods && !option?.available ? unavailableReason : description}
              </span>
            </span>
          </label>
        )
      })}
    </fieldset>
  )
}
