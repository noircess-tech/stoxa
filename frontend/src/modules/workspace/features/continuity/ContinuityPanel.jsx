import Button from '../../../../components/ui/Button.jsx'
import { isOnboardingPreview } from '../../../onboarding-preview/previewConfig.js'
import WorkspaceEmptyState from '../../components/WorkspaceEmptyState.jsx'
import { accountSessions } from '../../config/navigation.config.js'
import { useWorkspace } from '../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../hooks/useWorkspaceNavigation.js'

export default function ContinuityPanel() {
  const { setPanel } = useWorkspace()
  const workspacePath = useWorkspaceNavigation()
  return (
    <div className="space-y-4">
      <WorkspaceEmptyState icon="continuity" title="Your devices"
        description="Sign in on another device to open this organisation’s workspace." />
      {!isOnboardingPreview && <Button variant="secondary" className="workspace-button workspace-button-secondary"
        to={workspacePath(accountSessions)} onClick={() => setPanel(null)}>View active sessions</Button>}
    </div>
  )
}
