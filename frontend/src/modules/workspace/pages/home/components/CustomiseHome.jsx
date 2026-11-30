import Button from '../../../../../components/ui/Button.jsx'
import WorkspaceIcon from '../../../components/WorkspaceIcon.jsx'
import { useWorkspace } from '../../../hooks/useWorkspace.js'

export default function CustomiseHome() {
  const { setPanel } = useWorkspace()
  return <Button variant="secondary" className="workspace-button workspace-button-secondary" aria-haspopup="dialog"
    onClick={() => setPanel('personalisation')}>
    <WorkspaceIcon name="settings" className="size-5" /> Customise Home
  </Button>
}
