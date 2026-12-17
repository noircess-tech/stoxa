import FormField from '../../../components/forms/FormField.jsx'
import Input from '../../../components/ui/Input.jsx'

export function normalizeMpesaPhone(value) {
  const phone = value.replace(/[\s()-]/g, '')
  const match = /^(?:\+?254|0)([17]\d{8})$/.exec(phone)
  return match ? '+254' + match[1] : null
}

export default function MpesaPaymentForm({ value, onChange, disabled, error }) {
  return (
    <FormField label="M-PESA phone number" hint="Use the Safaricom number that should receive the payment prompt." error={error}>
      {props => (
        <Input {...props} name="mpesaPhone" type="tel" autoComplete="tel" inputMode="tel" maxLength={24}
          placeholder="0712 345 678" value={value} disabled={disabled}
          onChange={event => onChange(event.target.value)} required />
      )}
    </FormField>
  )
}
