import Badge from '../../../components/ui/Badge.jsx'
import { paymentStatuses } from '../services/paymentApi.js'

const labels = {
  [paymentStatuses.pending]: 'Payment pending',
  [paymentStatuses.confirmed]: 'Payment confirmed',
  [paymentStatuses.failed]: 'Payment failed',
  [paymentStatuses.expired]: 'Payment expired',
}

export default function PaymentStatusIndicator({ status }) {
  return (
    <div role="status">
      <Badge tone={status === paymentStatuses.confirmed ? 'accent' : 'neutral'}>{labels[status]}</Badge>
    </div>
  )
}
