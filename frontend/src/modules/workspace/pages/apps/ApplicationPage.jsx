import { Link, useParams } from 'react-router-dom'
import ModuleDocuments from '../../components/applications/ModuleDocuments.jsx'
import ApplicationRecords from '../../components/applications/ApplicationRecords.jsx'
import ComingSoon from '../../components/ComingSoon.jsx'
import PageHeader from '../../components/PageHeader.jsx'
import WorkspaceEmptyState from '../../components/WorkspaceEmptyState.jsx'
import { useApplicationAccess } from '../../hooks/useApplicationAccess.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export default function ApplicationPage() {
  const { appId } = useParams()
  const { demo, workspace, memberRole, account } = useWorkspace()
  const workspacePath = useWorkspaceNavigation()
  const app = useApplicationAccess().find(candidate => candidate.id === appId && candidate.type === 'business')
  if (!app?.canOpen) return (
    <div className="space-y-6">
      <PageHeader icon="lock" title={app?.name ?? 'Application unavailable'} />
      <WorkspaceEmptyState icon="lock" title="Application unavailable"
        description="Open applications assigned to your account from Home.">
        <Link className="text-action" to={workspacePath()}>Back to Home</Link>
      </WorkspaceEmptyState>
    </div>
  )

  const sandboxMode = workspace?.accessMode === 'ADMIN_PREVIEW'
  return (
    <div className="space-y-7">
      <PageHeader icon="apps" title={app.name} description={app.description} />
      {!demo && !sandboxMode && app.moduleCode && ['OWNER','ADMIN'].includes(memberRole) && <ModuleDocuments key={workspace.organisation.id+':'+app.moduleCode+':'+(account?.publicId||account?.email||'')} organisationId={workspace.organisation.id} moduleCode={app.moduleCode} />}
      {demo ? <ApplicationRecords key={app.id} app={app} /> :
        <ComingSoon
          title={sandboxMode ? 'Enabled in sandbox' : 'Included in your plan'}
          description="Operational tools are unavailable in this application workspace." />}
    </div>
  )
}
