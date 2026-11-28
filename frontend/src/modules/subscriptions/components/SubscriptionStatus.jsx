import Badge from '../../../components/ui/Badge.jsx'
import { subscriptionStatusLabels } from '../../organisation-dashboard/services/workspaceApi.js'

export default function SubscriptionStatus({ status }) {
  return <Badge tone={status === 'ACTIVE' ? 'accent' : 'neutral'}>{subscriptionStatusLabels[status]}</Badge>
}
