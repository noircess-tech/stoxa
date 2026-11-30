import { SubscriptionDetails } from '../../../subscriptions/pages/SubscriptionDetailsPage.jsx'
import { useWorkspace } from '../../hooks/useWorkspace.js'

export default function WorkspaceSubscriptionPage() {
  const { workspace, retry } = useWorkspace()
  return <SubscriptionDetails organisationId={workspace.organisation.id} workspace={workspace}
    status="ready" retry={retry} />
}
