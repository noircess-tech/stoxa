import Badge from '../../../components/ui/Badge.jsx'
import { paymentStatuses } from '../services/paymentApi.js'

const statuses = {
  [paymentStatuses.pending]: ['Payment pending', '◷'],
  [paymentStatuses.processing]: ['Payment processing', '◷'],
  [paymentStatuses.confirmed]: ['Payment confirmed', '✓'],
  [paymentStatuses.failed]: ['Payment failed', '×'],
  [paymentStatuses.expired]: ['Payment expired', '×'],
  [paymentStatuses.cancelled]: ['Payment cancelled', '×'],
}

export default function PaymentStatusIndicator({ status }) {
  const [label, icon] = statuses[status] ?? ['Payment status unavailable', '–']
  return (
    <div role="status">
      <Badge tone={status === paymentStatuses.confirmed ? 'accent' : 'neutral'}>
        <span aria-hidden="true" className="mr-1">{icon}</span>{label}
      </Badge>
    </div>
  )
}
