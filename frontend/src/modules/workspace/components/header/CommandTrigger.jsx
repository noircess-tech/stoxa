import { useWorkspace } from '../../hooks/useWorkspace.js'
import WorkspaceIcon from '../WorkspaceIcon.jsx'

export default function CommandTrigger() {
  const { panel, setPanel } = useWorkspace()
  return (
    <button type="button" aria-label="Open Command" aria-haspopup="dialog" aria-expanded={panel === 'command'}
      title="Command" onClick={() => setPanel('command')}
      className="flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-2 rounded-control text-sm text-body hover:bg-panel sm:border sm:border-accent/15 sm:bg-surface sm:px-3">
      <WorkspaceIcon name="search" />
      <span className="hidden sm:inline">Command</span>
      <kbd className="ml-4 hidden rounded-md border border-accent/15 bg-canvas px-1.5 py-0.5 font-sans text-[.68rem] font-medium lg:inline">Ctrl / ⌘ K</kbd>
    </button>
  )
}
