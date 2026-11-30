import { useEffect, useRef } from 'react'
import { m, useReducedMotion } from 'framer-motion'
import Modal from '../../../components/ui/Modal.jsx'
import { overlayEntrance } from '../animations/overlay.motion.js'
import { workspacePanels } from '../config/navigation.config.js'
import CommandPalette from '../features/command/CommandPalette.jsx'
import ContinuityPanel from '../features/continuity/ContinuityPanel.jsx'
import NotificationPanel from '../features/notifications/NotificationPanel.jsx'
import PersonalisationPanel from '../features/personalisation/PersonalisationPanel.jsx'
import { useWorkspace } from '../hooks/useWorkspace.js'
import { QuickCreateOptions } from '../pages/home/components/QuickCreate.jsx'
import AccountMenu from './header/AccountMenu.jsx'

const panels = {
  command: CommandPalette,
  continuity: ContinuityPanel,
  notifications: NotificationPanel,
  account: AccountMenu,
  personalisation: PersonalisationPanel,
  create: QuickCreateOptions,
}

export default function WorkspaceDialog() {
  const { panel, setPanel } = useWorkspace()
  const reducedMotion = useReducedMotion()
  const commandInput = useRef(null)
  const Panel = panels[panel]

  useEffect(() => {
    function openCommand(event) {
      if (event.defaultPrevented || event.repeat || event.altKey || event.shiftKey ||
          !(event.ctrlKey || event.metaKey) || event.key.toLowerCase() !== 'k' ||
          document.querySelector('dialog[open]')) return
      event.preventDefault()
      setPanel('command')
    }
    window.addEventListener('keydown', openCommand)
    return () => window.removeEventListener('keydown', openCommand)
  }, [setPanel])

  return (
    <Modal open={Boolean(Panel)} title={workspacePanels[panel]} onClose={() => setPanel(null)}
      initialFocusRef={panel === 'command' ? commandInput : undefined} className="workspace-dialog">
      {Panel && <m.div key={panel} {...overlayEntrance(reducedMotion)}><Panel inputRef={commandInput} /></m.div>}
    </Modal>
  )
}
