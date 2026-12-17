import { useWorkspace } from '../../hooks/useWorkspace.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'

export default function HeaderTrigger({ id, label, children, className = '' }) {
  const { panel, setPanel } = useWorkspace()
  return (
    <button type="button" aria-label={label} aria-haspopup="dialog" aria-expanded={panel === id} title={label}
      onClick={() => setPanel(id)}
      className={'grid size-11 shrink-0 cursor-pointer place-items-center rounded-control text-body transition-colors hover:bg-panel hover:text-heading ' + className}>
      {children ?? <WorkspaceIcon name={id} />}
    </button>
  )
}
