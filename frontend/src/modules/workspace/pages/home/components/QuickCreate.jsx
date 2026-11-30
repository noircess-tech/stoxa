import { Link } from 'react-router-dom'
import Button from '../../../../../components/ui/Button.jsx'
import WorkspaceIcon from '../../../components/WorkspaceIcon.jsx'
import { useWorkspace } from '../../../hooks/useWorkspace.js'
import { useWorkspaceNavigation } from '../../../hooks/useWorkspaceNavigation.js'

const actions = [
  { label: 'New task', path: 'my-work', icon: 'work', description: 'Preview how tasks and assignments will work.' },
  { label: 'New workflow', path: 'flow', icon: 'flow', description: 'Preview workflow setup and automation.' },
  { label: 'New space', path: 'spaces', icon: 'spaces', description: 'Preview how teams will organise shared work.' },
]

export function QuickCreateOptions() {
  const { setPanel } = useWorkspace()
  const workspacePath = useWorkspaceNavigation()
  return (
    <>
      <p className="mb-3 text-sm">Explore creation options for upcoming workspace tools.</p>
      <ul className="space-y-2">
        {actions.map(action => <li key={action.path}>
          <Link to={workspacePath(action.path)} onClick={() => setPanel(null)}
            className="flex min-h-12 items-center gap-3 rounded-control border border-accent/15 bg-surface px-3 py-2.5 hover:bg-panel">
            <WorkspaceIcon name={action.icon} className="size-5 shrink-0 text-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-heading">{action.label}</span>
              <span className="mt-0.5 block text-xs">{action.description}</span>
            </span>
            <WorkspaceIcon name="arrow" className="size-4 shrink-0 text-accent" />
          </Link>
        </li>)}
      </ul>
    </>
  )
}

export default function QuickCreate() {
  const { setPanel } = useWorkspace()
  return <Button className="workspace-button workspace-button-primary" aria-haspopup="dialog" onClick={() => setPanel('create')}>
    <WorkspaceIcon name="plus" className="size-5" /> Quick Create
  </Button>
}
