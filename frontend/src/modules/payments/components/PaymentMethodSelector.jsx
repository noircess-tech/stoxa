import RadioGroup from '../../../components/ui/RadioGroup.jsx'
import { paymentMethods } from '../services/paymentApi.js'

const options = [
  { value: paymentMethods.mpesa, label: 'M-Pesa' },
  { value: paymentMethods.card, label: 'Debit or credit card' },
]

export default function PaymentMethodSelector({ value, onChange, disabled }) {
  return <RadioGroup name="payment-method" legend="Payment method" options={options}
    value={value} onChange={onChange} disabled={disabled} required />
}
