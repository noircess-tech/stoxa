import { Search } from 'lucide-react'
import { useWorkspace } from '../../hooks/useWorkspace.js'

export default function CommandTrigger() {
  const { demo, panel, setPanel } = useWorkspace()
  const shortcut = /Mac|iPhone|iPad/i.test(navigator.userAgentData?.platform ?? navigator.platform) ? 'Cmd K' : 'Ctrl K'
  return (
    <button type="button" aria-label="Open workspace search" aria-haspopup="dialog" aria-expanded={panel === 'command'}
      onClick={() => setPanel('command')}
      className="workspace-frame flex min-h-11 min-w-11 cursor-pointer items-center justify-center gap-3 rounded-full
        text-sm text-body hover:text-heading focus-visible:outline-2 focus-visible:outline-accent md:w-full md:justify-start md:px-4">
      <Search size={18} strokeWidth={1.6} aria-hidden="true" />
      <span className="hidden truncate text-left md:block">{demo ? 'Search apps and sample records…' : 'Search apps and destinations…'}</span>
      <kbd className="ml-auto hidden shrink-0 rounded-md border border-accent/15 px-2 py-0.5 font-sans text-xs lg:inline">{shortcut}</kbd>
    </button>
  )
}
