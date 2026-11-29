import Badge from '../../../components/ui/Badge.jsx'
import { subscriptionStatusLabels } from '../services/subscriptionLifecycle.js'

export default function SubscriptionStatus({ status }) {
  return <Badge tone={['ACTIVE', 'ACTIVE_TRIAL', 'ACTIVE_COMPLIMENTARY'].includes(status) ? 'accent' : 'neutral'}>{subscriptionStatusLabels[status]}</Badge>
}
