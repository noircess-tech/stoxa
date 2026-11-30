import { Link, useParams } from 'react-router-dom'
import ComingSoon from '../../components/ComingSoon.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import WorkspaceEmptyState from '../../components/WorkspaceEmptyState.jsx'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export default function ApplicationPage() {
  const { appId } = useParams()
  const workspacePath = useWorkspaceNavigation()
  const app = useApplicationAccess().find(candidate => candidate.id === appId && candidate.type === 'business')
  if (!app?.canOpen) return (
    <div className="space-y-6">
      <PageHeader icon="lock" title={app?.name ?? 'Application unavailable'} />
      <WorkspaceEmptyState icon="lock" title="Application unavailable"
        description={app ? 'This application requires access through your organisation’s subscription.' : 'Browse the catalogue to find an application.'}>
        <Link className="text-action" to={workspacePath('apps')}>Back to Apps</Link>
      </WorkspaceEmptyState>
    </div>
  )

  return (
    <div className="space-y-7">
      <PageHeader icon="apps" title={app.name} description={app.description} />
      <ComingSoon title="Included in your plan" description="This application will open here when its module launches." back="apps" />
    </div>
  )
}
