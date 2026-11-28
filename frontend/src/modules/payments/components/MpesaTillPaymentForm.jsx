import FormField from '../../../components/forms/FormField.jsx'
import Input from '../../../components/ui/Input.jsx'

export function normalizeTillNumber(value) {
  const till = value.trim()
  return /^\d+$/.test(till) ? till : null
}

export default function MpesaTillPaymentForm({ value, onChange, disabled, error }) {
  return (
    <FormField label="Business Till number" error={error}
      hint="Enter the paying business’s M-PESA Till number. The prompt goes to the nominated operator.">
      {props => (
        <Input {...props} name="tillNumber" inputMode="numeric" autoComplete="off" value={value}
          disabled={disabled} onChange={event => onChange(event.target.value)} required />
      )}
    </FormField>
  )
}
